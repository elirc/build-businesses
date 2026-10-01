import { test } from "node:test";
import assert from "node:assert/strict";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { createWorkspace } from "../src/lib/ledger-migration";
import { expected, LedgerRepository } from "../src/lib/ledger-storage";
const data = {
  name: "Customer A",
  role: "customer",
  phone: "",
  location: "",
  notes: "",
};
async function fixture() {
  const factory = new IDBFactory();
  const repo = await LedgerRepository.open(factory, "test");
  return { factory, repo };
}
test("opening storage leaves a missing workspace missing", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  assert.equal(await repo.read(), null);
  assert.equal((await repo.backups()).length, 0);
});
test("initialization persists and reopening reads identical accepted data", async (t) => {
  const { repo, factory } = await fixture();
  const saved = await repo.initialize(createWorkspace());
  repo.close();
  const next = await LedgerRepository.open(factory, "test");
  t.after(() => next.close());
  assert.deepEqual(await next.read(), saved);
});
test("two initializers cannot replace each other", async (t) => {
  const { repo, factory } = await fixture();
  const other = await LedgerRepository.open(factory, "test");
  t.after(() => {
    repo.close();
    other.close();
  });
  const result = await Promise.allSettled([
    repo.initialize(createWorkspace()),
    other.initialize(createWorkspace()),
  ]);
  assert.equal(result.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(result.filter((r) => r.status === "rejected").length, 1);
});
test("two connections serialize competing edits with one accepted revision", async (t) => {
  const { repo, factory } = await fixture();
  const other = await LedgerRepository.open(factory, "test");
  t.after(() => {
    repo.close();
    other.close();
  });
  const w = await repo.initialize(createWorkspace());
  const reference = expected(w);
  const result = await Promise.allSettled([
    repo.command(reference, { type: "save", entity: "contacts", data }),
    other.command(reference, {
      type: "save",
      entity: "contacts",
      data: { ...data, name: "Customer B" },
    }),
  ]);
  assert.equal(result.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal((await repo.read())!.contacts.length, 1);
  assert.equal((await repo.read())!.revision, 1);
});
test("domain failure preserves all persisted data and audit history", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  const w = await repo.initialize(createWorkspace());
  await assert.rejects(
    repo.command(expected(w), {
      type: "save",
      entity: "contacts",
      data: { ...data, name: "" },
    }),
  );
  assert.deepEqual(await repo.read(), w);
});
test("a transaction abort after put is not acknowledged as saved", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  const w = await repo.initialize(createWorkspace());
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function (
    ...args: Parameters<IDBObjectStore["put"]>
  ) {
    const request = original.apply(this, args);
    this.transaction.abort();
    return request;
  };
  try {
    await assert.rejects(
      repo.command(expected(w), { type: "save", entity: "contacts", data }),
      /Storage did not accept/,
    );
  } finally {
    IDBObjectStore.prototype.put = original;
  }
  assert.deepEqual(await repo.read(), w);
  const retry = await repo.command(expected(w), {
    type: "save",
    entity: "contacts",
    data,
  });
  assert.equal(retry.contacts.length, 1);
});
test("synchronous quota failure keeps old state available", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  const w = await repo.initialize(createWorkspace());
  const original = IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put = function () {
    throw new DOMException(
      "Simulated full browser storage",
      "QuotaExceededError",
    );
  };
  try {
    await assert.rejects(
      repo.command(expected(w), { type: "save", entity: "contacts", data }),
      /Simulated/,
    );
  } finally {
    IDBObjectStore.prototype.put = original;
  }
  assert.deepEqual(await repo.read(), w);
});
test("reviewed replacement keeps exact prior state in recovery snapshots", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  let w = await repo.initialize(createWorkspace());
  w = await repo.command(expected(w), {
    type: "save",
    entity: "contacts",
    data,
  });
  const replacement = await repo.replace(
    expected(w),
    createWorkspace("food_stand", true),
  );
  assert.notEqual(replacement.workspaceId, w.workspaceId);
  assert.equal(replacement.revision, w.revision + 1);
  const backups = await repo.backups();
  assert.equal(backups.length, 1);
  assert.deepEqual(JSON.parse(backups[0].raw), w);
});
test("legacy initialization preserves original raw text byte-for-byte", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  const raw = ' { "schemaVersion": 2, "example": "original bytes" }\n';
  await repo.initialize(createWorkspace(), raw);
  assert.equal((await repo.backups())[0].raw, raw);
});
test("stale replacement cannot create a backup or discard intervening edits", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  const w = await repo.initialize(createWorkspace());
  const current = await repo.command(expected(w), {
    type: "save",
    entity: "contacts",
    data,
  });
  await assert.rejects(
    repo.replace(expected(w), createWorkspace()),
    /Another tab/,
  );
  assert.deepEqual(await repo.read(), current);
  assert.equal((await repo.backups()).length, 0);
});
test("old identity cannot overwrite a replacement even if a revision is forged equal", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  const w = await repo.initialize(createWorkspace());
  const current = await repo.replace(expected(w), createWorkspace());
  await assert.rejects(
    repo.command(
      { workspaceId: w.workspaceId, revision: current.revision },
      { type: "save", entity: "contacts", data },
    ),
    /Another tab/,
  );
});
test("malformed stored workspace is exported intact and never auto-repaired", async (t) => {
  const { repo, factory } = await fixture();
  t.after(() => repo.close());
  await repo.initialize(createWorkspace());
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open("test", 1);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const corrupt = { schemaVersion: 999, keep: "original" };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction("workspace", "readwrite");
    tx.objectStore("workspace").put(corrupt, "current");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
  db.close();
  await assert.rejects(repo.read());
  assert.deepEqual(JSON.parse(await repo.exportStored()), corrupt);
  await assert.rejects(repo.initialize(createWorkspace()));
  assert.deepEqual(JSON.parse(await repo.exportStored()), corrupt);
});
test("recovery capacity refusal preserves current workspace and all snapshots", async (t) => {
  const { repo } = await fixture();
  t.after(() => repo.close());
  let w = await repo.initialize(createWorkspace());
  for (let n = 0; n < 20; n++)
    w = await repo.replace(expected(w), createWorkspace());
  await assert.rejects(
    repo.replace(expected(w), createWorkspace()),
    /20 retained/,
  );
  assert.equal((await repo.backups()).length, 20);
  assert.deepEqual(await repo.read(), w);
});
