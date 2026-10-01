import { z } from "zod";
import {
  cents,
  day,
  entitySchemas,
  id,
  LedgerError,
  localDay,
  paid,
  profileSchema,
  quantity,
  settingsSchema,
  stockValue,
  validateWorkspace,
  type Entity,
  type EntityRecord,
  type Workspace,
} from "./ledger-schema";

export type Command =
  | { type: "save"; entity: Entity; id?: string; data: unknown }
  | { type: "delete"; entity: Entity; id: string }
  | {
      type: "payment";
      transactionId: string;
      date: string;
      amountCents: number;
      notes: string;
    }
  | {
      type: "movement";
      itemId: string;
      date: string;
      deltaMilli: number;
      reason: string;
      notes: string;
    }
  | { type: "complete"; id: string }
  | { type: "profile"; data: unknown }
  | { type: "settings"; data: unknown }
  | { type: "closing"; date: string; taskId: string; done: boolean };
const entityName = z.enum([
  "contacts",
  "transactions",
  "inventory",
  "assets",
  "logs",
  "reminders",
  "budgets",
]);
function find(w: Workspace, entity: Entity, key: string): EntityRecord {
  const row = w[entity].find((r) => r.id === key);
  if (!row)
    throw new LedgerError(
      "Record no longer exists. Refresh before continuing.",
      "missing",
    );
  return row;
}
export function nextOccurrence(
  r: Workspace["reminders"][number],
): string | null {
  if (r.repeat === "None") return null;
  const d = new Date(`${r.dueDate}T12:00:00Z`);
  if (r.repeat === "Monthly") {
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    const last = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
    ).getUTCDate();
    d.setUTCDate(Math.min(r.anchorDay, last));
  } else {
    const days = {
      Daily: 1,
      "Every 2 days": 2,
      "Twice weekly": r.repeatStep === 0 ? 3 : 4,
      Weekly: 7,
    }[r.repeat];
    d.setUTCDate(d.getUTCDate() + days);
  }
  return day.parse(d.toISOString().slice(0, 10));
}
export function applyCommand(
  input: Workspace,
  expectedRevision: number,
  command: Command,
  now = new Date(),
): Workspace {
  const w = validateWorkspace(input);
  if (w.revision !== expectedRevision)
    throw new LedgerError(
      "Another tab changed this workspace. Your draft is retained. Refresh and review before saving.",
      "conflict",
    );
  let entity = "workspace",
    entityId = "local";
  switch (command.type) {
    case "save": {
      const kind = entityName.parse(command.entity);
      entity = kind;
      const old = command.id ? find(w, kind, id.parse(command.id)) : undefined;
      const data = z.record(z.unknown()).parse(command.data);
      for (const key of [
        "id",
        "version",
        "openingPaidCents",
        "parentId",
        "anchorDay",
        "repeatStep",
        "status",
      ]) {
        // Asset status is an editable business attribute; reminder status is a workflow.
        if (key === "status" && kind === "assets") continue;
        if (Object.hasOwn(data, key))
          throw new LedgerError(`Do not supply the protected ${key} field.`);
      }
      const identity = {
        id: old?.id ?? crypto.randomUUID(),
        version: old ? old.version + 1 : 1,
      };
      entityId = identity.id;
      let internal: Record<string, unknown> = {};
      if (kind === "transactions") {
        const previous = w.transactions.find((t) => t.id === old?.id);
        internal = { openingPaidCents: previous?.openingPaidCents ?? 0 };
        if (
          previous &&
          paid(w, previous.id) > 0 &&
          (data.type !== previous.type ||
            data.contactId !== previous.contactId ||
            data.party !== previous.party)
        )
          throw new LedgerError(
            "Paid records retain their direction and counterparty. Add a correction record with an explanatory note.",
          );
      }
      if (kind === "inventory") {
        const previous = w.inventory.find((i) => i.id === old?.id);
        if (
          previous &&
          w.movements.some((m) => m.itemId === previous.id) &&
          (data.openingMilli !== previous.openingMilli ||
            data.unit !== previous.unit)
        )
          throw new LedgerError(
            "Opening stock and units are fixed after movements. Record an adjustment with a reason.",
          );
      }
      if (kind === "reminders") {
        const previous = w.reminders.find((r) => r.id === old?.id);
        if (previous && (previous.status === "done" || previous.parentId))
          throw new LedgerError(
            "Recurring history is fixed. Create a separate reminder for a changed schedule.",
          );
        internal = {
          status: previous?.status ?? "open",
          parentId: previous?.parentId ?? "",
          anchorDay: Number(String(data.dueDate).slice(8)),
          repeatStep: 0,
        };
      }
      const result = entitySchemas[kind].parse({
        ...data,
        ...internal,
        ...identity,
      });
      const collection = w[kind] as EntityRecord[];
      if (old)
        collection[collection.findIndex((r) => r.id === old.id)] = result;
      else collection.push(result);
      break;
    }
    case "delete": {
      const kind = entityName.parse(command.entity);
      const old = find(w, kind, id.parse(command.id));
      entity = kind;
      entityId = old.id;
      if (kind === "transactions" && paid(w, old.id) > 0)
        throw new LedgerError(
          "A record with settlement history cannot be deleted.",
        );
      if (
        kind === "reminders" &&
        w.reminders.find((r) => r.id === old.id)?.parentId
      )
        throw new LedgerError(
          "Recurring occurrences retain their parent history.",
        );
      const collection = w[kind] as EntityRecord[];
      collection.splice(
        collection.findIndex((r) => r.id === old.id),
        1,
      );
      // Final workspace validation protects every foreign key, including payment,
      // movement, contact, asset-log, and recurring-parent references.
      break;
    }
    case "payment": {
      const commandSchema = z
        .object({
          type: z.literal("payment"),
          transactionId: id,
          date: day,
          amountCents: cents.refine((n) => n > 0),
          notes: z.string().max(2000),
        })
        .strict();
      const { type: ignored, ...payment } = commandSchema.parse(command);
      void ignored;
      const t = w.transactions.find((t) => t.id === payment.transactionId);
      if (!t) throw new LedgerError("Transaction no longer exists.");
      w.payments.push({ ...payment, id: crypto.randomUUID() });
      t.version++;
      entity = "transactions";
      entityId = t.id;
      break;
    }
    case "movement": {
      const c = z
        .object({
          type: z.literal("movement"),
          itemId: id,
          date: day,
          deltaMilli: z
            .number()
            .int()
            .min(-1_000_000_000)
            .max(1_000_000_000)
            .refine((n) => n !== 0),
          reason: z.string().trim().min(1).max(160),
          notes: z.string().max(2000),
        })
        .strict()
        .parse(command);
      const item = w.inventory.find((i) => i.id === c.itemId);
      if (!item) throw new LedgerError("Inventory item no longer exists.");
      const { type: ignored, ...movement } = c;
      void ignored;
      w.movements.push({ ...movement, id: crypto.randomUUID() });
      item.version++;
      entity = "inventory";
      entityId = item.id;
      break;
    }
    case "complete": {
      const r = w.reminders.find((r) => r.id === id.parse(command.id));
      if (!r) throw new LedgerError("Reminder no longer exists.");
      if (r.status === "done") return w;
      r.status = "done";
      r.version++;
      const next = nextOccurrence(r);
      if (next)
        w.reminders.push({
          ...r,
          id: crypto.randomUUID(),
          version: 1,
          status: "open",
          dueDate: next,
          parentId: r.id,
          repeatStep:
            r.repeat === "Twice weekly" ? 1 - r.repeatStep : r.repeatStep,
        });
      entity = "reminders";
      entityId = r.id;
      break;
    }
    case "profile": {
      const profile = profileSchema.parse(command.data);
      if (
        profile.currency !== w.profile.currency &&
        (w.transactions.length ||
          w.inventory.length ||
          w.assets.length ||
          w.budgets.length)
      )
        throw new LedgerError(
          "Currency is fixed while valued records exist. Currency conversion requires a separate migration.",
        );
      w.profile = profile;
      break;
    }
    case "settings":
      w.settings = settingsSchema.parse(command.data);
      break;
    case "closing": {
      const c = z
        .object({
          type: z.literal("closing"),
          date: day,
          taskId: id,
          done: z.boolean(),
        })
        .strict()
        .parse(command);
      if (c.date !== localDay(now))
        throw new LedgerError(
          "The local day changed. Refresh before updating the closing checklist.",
        );
      let closing = w.closings.find((row) => row.date === c.date);
      if (!closing) {
        closing = {
          id: crypto.randomUUID(),
          date: c.date,
          tasks: w.settings.checklistLabels.map((label, index) => ({
            id: `task-${index + 1}`,
            label,
            done: false,
          })),
        };
        w.closings.push(closing);
      }
      const task = closing.tasks.find((t) => t.id === c.taskId);
      if (!task) throw new LedgerError("Checklist task no longer exists.");
      task.done = c.done;
      entity = "closings";
      entityId = closing.id;
      break;
    }
    default:
      throw new LedgerError("Unsupported command.");
  }
  w.revision++;
  w.auditEvents.push({
    id: crypto.randomUUID(),
    at: now.toISOString(),
    actor: w.settings.dataSteward,
    action: command.type,
    entity,
    entityId,
    summary: `Accepted ${command.type} for ${entity} at workspace revision ${w.revision}.`,
  });
  return validateWorkspace(w);
}
export function totals(w: Workspace) {
  const sum = (type: "income" | "expense", settled: boolean) =>
    w.transactions
      .filter((t) => t.type === type)
      .reduce((n, t) => n + (settled ? paid(w, t.id) : t.amountCents), 0);
  const income = sum("income", false),
    expense = sum("expense", false),
    received = sum("income", true),
    paidOut = sum("expense", true);
  return {
    income,
    expense,
    received,
    paidOut,
    cash: received - paidOut,
    receivable: income - received,
    payable: expense - paidOut,
    lowStock: w.inventory.filter((i) => quantity(w, i.id) <= i.reorderMilli),
    inventoryValue: Number(
      w.inventory.reduce(
        (sum, i) => sum + stockValue(quantity(w, i.id), i.unitCostCents),
        BigInt(0),
      ),
    ),
  };
}
