import { applyCommand, type Command } from "./ledger-domain";
import {
  LedgerError,
  validateWorkspace,
  type Workspace,
} from "./ledger-schema";
export const DATABASE_NAME = "localops-ledger-v3";
export const LEGACY_KEY = "local-operation-ledger-v1";
export type Expected = { workspaceId: string; revision: number };
export const expected = (w: Workspace): Expected => ({
  workspaceId: w.workspaceId,
  revision: w.revision,
});
export type Backup = { id: string; at: string; reason: string; raw: string };

export class LedgerRepository {
  constructor(private readonly db: IDBDatabase) {}
  static open(
    factory: IDBFactory = indexedDB,
    name = DATABASE_NAME,
  ): Promise<LedgerRepository> {
    return new Promise((resolve, reject) => {
      const request = factory.open(name, 1);
      let abandoned = false;
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore("workspace");
        db.createObjectStore("backups", { keyPath: "id" });
      };
      request.onerror = () =>
        reject(
          new LedgerError(
            "Browser storage could not be opened. No stored records were replaced.",
            "storage",
          ),
        );
      request.onblocked = () => {
        abandoned = true;
        reject(
          new LedgerError(
            "Close older LocalOps tabs before opening this storage version.",
            "storage",
          ),
        );
      };
      request.onsuccess = () => {
        if (abandoned) {
          request.result.close();
          return;
        }
        request.result.onversionchange = () => request.result.close();
        resolve(new LedgerRepository(request.result));
      };
    });
  }
  close() {
    this.db.close();
  }
  private readValue<T>(
    storeName: "workspace" | "backups",
    all = false,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      let value: T;
      const tx = this.db.transaction(storeName, "readonly");
      const request = all
        ? tx.objectStore(storeName).getAll()
        : tx.objectStore(storeName).get("current");
      request.onsuccess = () => {
        value = request.result as T;
      };
      tx.oncomplete = () => resolve(value);
      tx.onabort = () =>
        reject(new LedgerError("Browser storage read failed.", "storage"));
    });
  }
  async read(): Promise<Workspace | null> {
    const value = await this.readValue<unknown>("workspace");
    return value === undefined ? null : validateWorkspace(value);
  }
  async exportStored(): Promise<string> {
    const value = await this.readValue<unknown>("workspace");
    if (value === undefined)
      throw new LedgerError("No stored workspace exists.");
    return JSON.stringify(value, null, 2);
  }
  backups(): Promise<Backup[]> {
    return this.readValue<Backup[]>("backups", true);
  }
  command(reference: Expected, command: Command): Promise<Workspace> {
    return this.write(reference, (current) => {
      if (!current) throw new LedgerError("Workspace is missing.");
      return applyCommand(current, reference.revision, command);
    });
  }
  initialize(candidate: Workspace, legacyRaw?: string): Promise<Workspace> {
    return this.write(
      null,
      () =>
        validateWorkspace({
          ...candidate,
          revision: 0,
          workspaceId: crypto.randomUUID(),
        }),
      legacyRaw === undefined
        ? undefined
        : {
            raw: legacyRaw,
            reason: "Original localStorage text before reviewed migration",
          },
    );
  }
  replace(reference: Expected, candidate: Workspace): Promise<Workspace> {
    const validated = validateWorkspace(candidate);
    return this.write(
      reference,
      (current) =>
        validateWorkspace({
          ...validated,
          revision: (current?.revision ?? 0) + 1,
          workspaceId: crypto.randomUUID(),
        }),
      { reason: "Workspace before reviewed replacement" },
    );
  }
  private write(
    reference: Expected | null,
    change: (current: Workspace | null) => Workspace,
    backup?: { raw?: string; reason: string },
  ): Promise<Workspace> {
    return new Promise((resolve, reject) => {
      let result: Workspace;
      let failure: unknown;
      const tx = this.db.transaction(
        backup ? ["workspace", "backups"] : ["workspace"],
        "readwrite",
        { durability: "strict" },
      );
      const store = tx.objectStore("workspace");
      const request = store.get("current");
      const abort = (error: unknown) => {
        failure = error;
        tx.abort();
      };
      request.onsuccess = () => {
        try {
          const current =
            request.result === undefined
              ? null
              : validateWorkspace(request.result);
          if (
            reference === null
              ? current !== null
              : !current ||
                current.workspaceId !== reference.workspaceId ||
                current.revision !== reference.revision
          )
            throw new LedgerError(
              "Another tab changed the workspace. Refresh and review your retained draft.",
              "conflict",
            );
          const candidate = change(current);
          // The callback must be synchronous; unrelated awaited work can deactivate IDB transactions.
          result = validateWorkspace(candidate);
          if (backup) {
            const backups = tx.objectStore("backups");
            const count = backups.count();
            count.onsuccess = () => {
              try {
                if (count.result >= 20)
                  throw new LedgerError(
                    "The 20 retained recovery snapshots are full. Export them and use a separate workspace before another replacement.",
                  );
                backups.add({
                  id: crypto.randomUUID(),
                  at: new Date().toISOString(),
                  reason: backup.reason,
                  raw: backup.raw ?? JSON.stringify(current),
                } satisfies Backup);
                store.put(result, "current");
              } catch (error) {
                abort(error);
              }
            };
          } else store.put(result, "current");
        } catch (error) {
          abort(error);
        }
      };
      tx.onabort = () =>
        reject(
          failure ??
            new LedgerError(
              "Storage did not accept this change. Your draft is retained; export a backup and check available browser storage.",
              "storage",
            ),
        );
      tx.oncomplete = () => resolve(result);
    });
  }
}
