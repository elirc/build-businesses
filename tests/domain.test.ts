import { test } from "node:test";
import assert from "node:assert/strict";
import {
  applyCommand,
  nextOccurrence,
  totals,
  type Command,
} from "../src/lib/ledger-domain";
import {
  createWorkspace,
  migrate,
  partialTransactions,
} from "../src/lib/ledger-migration";
import { createInitialLedger } from "../src/lib/local-business";
import {
  csvCell,
  decimal,
  localDay,
  paid,
  quantity,
  stockValue,
  validateWorkspace,
  type Workspace,
} from "../src/lib/ledger-schema";
import { fields, initialDraft, parseDraft } from "../src/lib/ledger-fields";
const transact = (w: Workspace, c: Command) => applyCommand(w, w.revision, c);
const contact = {
  name: "Mira",
  role: "customer",
  phone: "",
  location: "",
  notes: "",
};
const money = {
  date: "2026-09-09",
  type: "income",
  category: "Sales",
  description: "Market sale",
  amountCents: 1050,
  party: "Mira",
  contactId: "",
  notes: "",
};
const item = {
  name: "Rice",
  category: "Food",
  unit: "kg",
  openingMilli: 2500,
  reorderMilli: 1000,
  unitCostCents: 125,
  supplierId: "",
  notes: "",
};
const reminder = {
  title: "Month close",
  dueDate: "2026-01-31",
  repeat: "Monthly",
  relatedTo: "Ledger",
};
function sale() {
  return transact(createWorkspace(), {
    type: "save",
    entity: "transactions",
    data: money,
  });
}
function stock() {
  return transact(createWorkspace(), {
    type: "save",
    entity: "inventory",
    data: item,
  });
}
function payment(w: Workspace, amountCents: number) {
  return transact(w, {
    type: "payment",
    transactionId: w.transactions[0].id,
    date: "2026-09-09",
    amountCents,
    notes: "Cash counted",
  });
}
for (const op of [
  "pig_raising",
  "rice_mill",
  "crop_farming",
  "food_stand",
  "custom",
] as const)
  test(`template ${op} has validated explicit sample and empty modes`, () => {
    const empty = createWorkspace(op);
    assert.equal(empty.transactions.length, 0);
    assert.equal(empty.inventory.length, 0);
    const sample = createWorkspace(op, true);
    assert.equal(sample.transactions.length, 2);
    assert.ok(sample.inventory.length);
    assert.equal(totals(sample).cash, 2700);
  });
test("decimal parsing is exact and rejects excess precision, exponent and blanks", () => {
  assert.equal(decimal("10.05", 2), 1005);
  assert.equal(decimal("-0.125", 3, true), -125);
  for (const v of ["1.001", "", "NaN", "Infinity", "1e2", "-1"])
    assert.throws(() => decimal(v, 2));
});
test("schema refuses extra fields, impossible dates and future versions", () => {
  const w = sale();
  assert.throws(() => validateWorkspace({ ...w, extra: true }));
  assert.throws(() => validateWorkspace({ ...w, schemaVersion: 4 }));
  w.transactions[0].date = "2026-02-30";
  assert.throws(() => validateWorkspace(w));
});
test("create update and delete contact use distinct versions and retain audit", () => {
  let w = transact(createWorkspace(), {
    type: "save",
    entity: "contacts",
    data: contact,
  });
  const id = w.contacts[0].id;
  w = transact(w, {
    type: "save",
    entity: "contacts",
    id,
    data: { ...contact, name: "Mira Chen" },
  });
  assert.equal(w.contacts[0].version, 2);
  w = transact(w, { type: "delete", entity: "contacts", id });
  assert.equal(w.contacts.length, 0);
  assert.equal(w.auditEvents.length, 4);
});
test("a stale revision rejects edits without mutating the input", () => {
  const w = sale(),
    before = JSON.stringify(w);
  assert.throws(
    () =>
      applyCommand(w, w.revision - 1, {
        type: "save",
        entity: "contacts",
        data: contact,
      }),
    /Another tab/,
  );
  assert.equal(JSON.stringify(w), before);
});
test("unpaid transactions affect commitments but not cash", () => {
  const t = totals(sale());
  assert.equal(t.income, 1050);
  assert.equal(t.cash, 0);
  assert.equal(t.receivable, 1050);
});
test("partial then final payments update exact outstanding and cash", () => {
  let w = payment(sale(), 301);
  assert.equal(totals(w).cash, 301);
  assert.equal(totals(w).receivable, 749);
  w = payment(w, 749);
  assert.equal(paid(w, w.transactions[0].id), 1050);
  assert.equal(w.payments.length, 2);
});
test("overpayments and zero payments reject atomically", () => {
  const w = sale(),
    before = JSON.stringify(w);
  assert.throws(() => payment(w, 1051), /exceed/);
  assert.throws(() => payment(w, 0));
  assert.equal(JSON.stringify(w), before);
});
test("payment references and dates are checked", () => {
  const w = sale();
  assert.throws(() =>
    transact(w, {
      type: "payment",
      transactionId: "missing",
      amountCents: 1,
      date: "2026-09-09",
      notes: "",
    }),
  );
  assert.throws(
    () =>
      transact(w, {
        type: "payment",
        transactionId: w.transactions[0].id,
        amountCents: 1,
        date: "2026-09-08",
        notes: "",
      }),
    /precedes/,
  );
});
test("expense settlements reduce cash and keep payables separate", () => {
  let w = transact(sale(), {
    type: "save",
    entity: "transactions",
    data: { ...money, type: "expense", description: "Feed" },
  });
  w = transact(w, {
    type: "payment",
    transactionId: w.transactions[1].id,
    amountCents: 150,
    date: "2026-09-09",
    notes: "",
  });
  assert.equal(totals(w).cash, -150);
  assert.equal(totals(w).receivable, 1050);
  assert.equal(totals(w).payable, 900);
});
test("paid records cannot change counterparty, shrink below paid or be deleted", () => {
  const w = payment(sale(), 500),
    id = w.transactions[0].id;
  assert.throws(() =>
    transact(w, { type: "delete", entity: "transactions", id }),
  );
  assert.throws(() =>
    transact(w, {
      type: "save",
      entity: "transactions",
      id,
      data: { ...money, party: "Other" },
    }),
  );
  assert.throws(() =>
    transact(w, {
      type: "save",
      entity: "transactions",
      id,
      data: { ...money, amountCents: 499 },
    }),
  );
});
test("stock movements derive exact fractional quantity", () => {
  let w = stock();
  w = transact(w, {
    type: "movement",
    itemId: w.inventory[0].id,
    date: "2026-09-09",
    deltaMilli: -125,
    reason: "Sold",
    notes: "",
  });
  assert.equal(quantity(w, w.inventory[0].id), 2375);
  assert.equal(w.inventory[0].openingMilli, 2500);
  assert.equal(w.movements[0].deltaMilli, -125);
});
test("overdraw rejects the entire movement and audit", () => {
  const w = stock(),
    before = JSON.stringify(w);
  assert.throws(
    () =>
      transact(w, {
        type: "movement",
        itemId: w.inventory[0].id,
        date: "2026-09-09",
        deltaMilli: -2501,
        reason: "Sold",
        notes: "",
      }),
    /Stock/,
  );
  assert.equal(JSON.stringify(w), before);
});
test("stock history protects item deletion, units and opening quantity", () => {
  let w = stock();
  const id = w.inventory[0].id;
  w = transact(w, {
    type: "movement",
    itemId: id,
    date: "2026-09-09",
    deltaMilli: 1,
    reason: "Count",
    notes: "",
  });
  assert.throws(() => transact(w, { type: "delete", entity: "inventory", id }));
  assert.throws(() =>
    transact(w, {
      type: "save",
      entity: "inventory",
      id,
      data: { ...item, openingMilli: 2000 },
    }),
  );
  assert.throws(() =>
    transact(w, {
      type: "save",
      entity: "inventory",
      id,
      data: { ...item, unit: "bags" },
    }),
  );
});
test("item names and budget category/type pairs ignore case for uniqueness", () => {
  const w = stock();
  assert.throws(
    () =>
      transact(w, {
        type: "save",
        entity: "inventory",
        data: { ...item, name: "RICE" },
      }),
    /unique/,
  );
  let b = createWorkspace();
  const data = {
    type: "expense",
    category: "Feed",
    monthlyLimitCents: 1000,
    notes: "",
  };
  b = transact(b, { type: "save", entity: "budgets", data });
  assert.throws(
    () =>
      transact(b, {
        type: "save",
        entity: "budgets",
        data: { ...data, category: "feed" },
      }),
    /unique/,
  );
});
test("contact references block delete instead of clearing history", () => {
  let w = transact(createWorkspace(), {
    type: "save",
    entity: "contacts",
    data: contact,
  });
  const id = w.contacts[0].id;
  w = transact(w, {
    type: "save",
    entity: "transactions",
    data: { ...money, contactId: id },
  });
  assert.throws(
    () => transact(w, { type: "delete", entity: "contacts", id }),
    /missing/,
  );
  assert.equal(w.transactions[0].contactId, id);
});
test("asset and daily-log CRUD preserve references", () => {
  let w = createWorkspace();
  const data = {
    name: "Mill",
    type: "Machine",
    status: "active",
    quantityMilli: 1000,
    valueCents: 20000,
    acquiredDate: "2026-01-01",
    nextServiceDate: "",
    responsibleContactId: "",
    notes: "",
  };
  w = transact(w, { type: "save", entity: "assets", data });
  const id = w.assets[0].id;
  w = transact(w, {
    type: "save",
    entity: "logs",
    data: {
      date: "2026-09-09",
      title: "Service",
      category: "Care",
      linkedAssetId: id,
      notes: "Replaced belt",
    },
  });
  assert.throws(() => transact(w, { type: "delete", entity: "assets", id }));
  w = transact(w, { type: "delete", entity: "logs", id: w.logs[0].id });
  w = transact(w, { type: "delete", entity: "assets", id });
  assert.equal(w.assets.length, 0);
});
test("monthly reminders clamp February then retain the January anchor", () => {
  let w = transact(createWorkspace(), {
    type: "save",
    entity: "reminders",
    data: reminder,
  });
  w = transact(w, { type: "complete", id: w.reminders[0].id });
  assert.equal(w.reminders[1].dueDate, "2026-02-28");
  w = transact(w, { type: "complete", id: w.reminders[1].id });
  assert.equal(w.reminders[2].dueDate, "2026-03-31");
});
test("completing again creates no duplicate successor or audit event", () => {
  let w = transact(createWorkspace(), {
    type: "save",
    entity: "reminders",
    data: reminder,
  });
  const id = w.reminders[0].id;
  w = transact(w, { type: "complete", id });
  const before = JSON.stringify(w);
  w = transact(w, { type: "complete", id });
  assert.equal(JSON.stringify(w), before);
  assert.throws(() =>
    transact(w, { type: "delete", entity: "reminders", id: w.reminders[1].id }),
  );
});
test("twice weekly alternates three and four calendar days", () => {
  let w = transact(createWorkspace(), {
    type: "save",
    entity: "reminders",
    data: { ...reminder, dueDate: "2026-09-07", repeat: "Twice weekly" },
  });
  w = transact(w, { type: "complete", id: w.reminders[0].id });
  w = transact(w, { type: "complete", id: w.reminders[1].id });
  assert.deepEqual(
    w.reminders.map((r) => r.dueDate),
    ["2026-09-07", "2026-09-10", "2026-09-14"],
  );
});
test("one-time reminder completion creates no successor", () => {
  let w = transact(createWorkspace(), {
    type: "save",
    entity: "reminders",
    data: { ...reminder, repeat: "None" },
  });
  assert.equal(nextOccurrence(w.reminders[0]), null);
  w = transact(w, { type: "complete", id: w.reminders[0].id });
  assert.equal(w.reminders.length, 1);
});
test("closing checklist accepts only current local day and keeps yesterday", () => {
  let w = createWorkspace();
  const now = new Date(2026, 8, 9, 12);
  const yesterday = "2026-09-08";
  w = applyCommand(
    w,
    w.revision,
    { type: "closing", date: localDay(now), taskId: "task-1", done: true },
    now,
  );
  assert.equal(
    w.closings.find((c) => c.date === "2026-09-09")?.tasks[0].done,
    true,
  );
  assert.throws(
    () =>
      applyCommand(
        w,
        w.revision,
        { type: "closing", date: yesterday, taskId: "task-1", done: true },
        now,
      ),
    /day changed/,
  );
  const tomorrow = new Date(2026, 8, 10, 12);
  w = applyCommand(
    w,
    w.revision,
    { type: "closing", date: localDay(tomorrow), taskId: "task-1", done: true },
    tomorrow,
  );
  assert.ok(w.closings.find((c) => c.date === "2026-09-09"));
});
test("currency cannot relabel existing financial records", () => {
  const w = sale();
  assert.throws(
    () =>
      transact(w, { type: "profile", data: { ...w.profile, currency: "PHP" } }),
    /Currency/,
  );
});
test("CSV escapes quotes and formula prefixes including whitespace", () => {
  assert.equal(csvCell('a"b'), '"a""b"');
  for (const v of ["=1", " +SUM(A1)", "\t@x", "-2"])
    assert.ok(csvCell(v).startsWith("\"'"));
});
test("unknown/prototype category names remain ordinary data", () => {
  let w = transact(createWorkspace(), {
    type: "save",
    entity: "transactions",
    data: { ...money, category: "__proto__" },
  });
  w = transact(w, {
    type: "save",
    entity: "budgets",
    data: {
      type: "income",
      category: "constructor",
      monthlyLimitCents: 100,
      notes: "",
    },
  });
  assert.equal(totals(w).income, 1050);
  assert.equal(w.budgets[0].category, "constructor");
});
test("migration retains intentionally empty arrays", () => {
  const old = createInitialLedger();
  old.contacts = [];
  old.budgets = [];
  old.auditEvents = [];
  const w = migrate(JSON.stringify(old));
  assert.equal(w.contacts.length, 0);
  assert.equal(w.budgets.length, 0);
});
test("migration never invents missing partial settlement amounts", () => {
  const old = createInitialLedger();
  old.transactions[0].status = "partial";
  const raw = JSON.stringify(old);
  assert.equal(partialTransactions(raw).length, 1);
  assert.throws(() => migrate(raw), /actual amount/);
  const w = migrate(raw, { [old.transactions[0].id]: "12.34" });
  assert.equal(w.transactions[0].openingPaidCents, 1234);
  assert.equal(w.payments.length, 0);
  assert.equal(JSON.stringify(old), raw);
});
test("migration rejects malformed, unknown shape, ambiguous rounding and invalid partial values", () => {
  assert.throws(() => migrate("{"));
  assert.throws(() => migrate("{}"));
  const old = createInitialLedger();
  old.transactions[0].amount = 1.234;
  assert.throws(() => migrate(JSON.stringify(old)));
  old.transactions[0].amount = 10;
  old.transactions[0].status = "partial";
  for (const v of ["0", "10", "11"])
    assert.throws(() =>
      migrate(JSON.stringify(old), { [old.transactions[0].id]: v }),
    );
});
test("migration reconstructs opening stock and preserves movement entries", () => {
  const old = createInitialLedger();
  const item = old.inventory[0];
  item.quantity = 5;
  old.movements = [
    {
      id: "movement-1",
      itemId: item.id,
      date: "2026-09-09",
      change: -2,
      reason: "Used",
      notes: "",
    },
  ];
  const w = migrate(JSON.stringify(old));
  assert.equal(w.inventory[0].openingMilli, 7000);
  assert.equal(quantity(w, item.id), 5000);
  assert.equal(w.movements[0].deltaMilli, -2000);
});
test("legacy One time reminders map to None", () => {
  const old = createInitialLedger();
  old.reminders[0].repeat = "One time";
  assert.equal(migrate(JSON.stringify(old)).reminders[0].repeat, "None");
});
test("V3 round trips without manufacturing missing records or new identity", () => {
  const w = sale();
  assert.deepEqual(migrate(JSON.stringify(w)), w);
});
test("form parsing preserves exact cents and stock scale", () => {
  const data = initialDraft(fields.inventory, {
    ...item,
    id: "test",
    version: 1,
  });
  assert.equal(data.unitCostCents, "1.25");
  assert.equal(data.openingMilli, "2.500");
  assert.deepEqual(parseDraft(fields.inventory, data), item);
});
test("protected fields and invalid foreign keys reject at the command boundary", () => {
  const w = createWorkspace();
  assert.throws(
    () =>
      transact(w, {
        type: "save",
        entity: "transactions",
        data: { ...money, openingPaidCents: 1 },
      }),
    /protected/,
  );
  assert.throws(() =>
    transact(w, {
      type: "save",
      entity: "transactions",
      data: { ...money, contactId: "missing" },
    }),
  );
});
test("stock valuation multiplies exactly before rounding and bounds report totals", () => {
  assert.equal(stockValue(999999999, 999999999), BigInt("999999998000000"));
  assert.equal(stockValue(500, 1), BigInt(1));
  assert.throws(
    () =>
      transact(createWorkspace(), {
        type: "save",
        entity: "inventory",
        data: { ...item, openingMilli: 999999999, unitCostCents: 999999999 },
      }),
    /reporting limit/,
  );
});
test("calendar boundary failure does not complete the last supported reminder", () => {
  const w = transact(createWorkspace(), {
      type: "save",
      entity: "reminders",
      data: { ...reminder, dueDate: "2099-12-31", repeat: "Daily" },
    }),
    before = JSON.stringify(w);
  assert.throws(() => transact(w, { type: "complete", id: w.reminders[0].id }));
  assert.equal(JSON.stringify(w), before);
});

import { clampPage, matchContacts } from "../src/lib/contact-filter";

test("ticket 1: role filter composes with literal search and never treats the query as a pattern", () => {
  const base = { phone: "", email: "", notes: "", createdAt: "2026-01-01", updatedAt: "2026-01-01" };
  const contacts = [
    { id: "1", name: "Mira Supplies", role: "supplier", ...base },
    { id: "2", name: "Mira Customer", role: "customer", ...base },
    { id: "3", name: "Mira .*", role: "supplier", ...base },
  ] as unknown as Parameters<typeof matchContacts>[0];
  assert.deepEqual(matchContacts(contacts, "supplier", "mira").map((c) => c.id), ["1", "3"]);
  assert.deepEqual(matchContacts(contacts, "all", "mira").map((c) => c.id), ["1", "2", "3"]);
  assert.deepEqual(matchContacts(contacts, "all", ".*").map((c) => c.id), ["3"]);
  assert.deepEqual(matchContacts(contacts, "all", "[").map((c) => c.id), []);
});

test("ticket 1: deleting the last row on the last page clamps to a valid page", () => {
  assert.deepEqual(clampPage(3, 25), { pageCount: 3, currentPage: 3 });
  assert.deepEqual(clampPage(3, 24), { pageCount: 2, currentPage: 2 });
  assert.deepEqual(clampPage(3, 0), { pageCount: 1, currentPage: 1 });
  assert.deepEqual(clampPage(0, 5), { pageCount: 1, currentPage: 1 });
});
