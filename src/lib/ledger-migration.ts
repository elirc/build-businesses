import { z } from "zod";
import { createInitialLedger, type OperationType } from "./local-business";
import {
  cents,
  day,
  decimal,
  id,
  LedgerError,
  localDay,
  parseJson,
  profileSchema,
  validateWorkspace,
  type Workspace,
} from "./ledger-schema";
const str = z.string().max(2000),
  optional = z.string().max(2000).optional();
const real = z.number().finite().min(0).max(1_000_000);
const legacyId = { id };
const legacyTransaction = z
  .object({
    ...legacyId,
    date: day,
    type: z.enum(["income", "expense"]),
    category: str,
    description: str,
    amount: real,
    party: str,
    contactId: optional,
    status: z.enum(["paid", "owed", "partial"]),
    notes: str,
  })
  .strict();
const legacySchema = z
  .object({
    schemaVersion: z.literal(2),
    profile: z
      .object({
        name: str,
        ownerName: str,
        location: str,
        currency: str,
        mode: z.enum(["simple_local", "growing_local", "small_enterprise"]),
        operationType: profileSchema.shape.operationType,
      })
      .strict(),
    transactions: z.array(legacyTransaction).max(2000),
    inventory: z
      .array(
        z
          .object({
            ...legacyId,
            name: str,
            category: str,
            unit: str,
            quantity: real,
            reorderLevel: real,
            unitCost: real,
            supplierId: optional,
            notes: str,
          })
          .strict(),
      )
      .max(2000),
    movements: z
      .array(
        z
          .object({
            ...legacyId,
            itemId: id,
            date: day,
            change: z.number().finite().min(-1_000_000).max(1_000_000),
            reason: str,
            notes: str,
          })
          .strict(),
      )
      .max(2000),
    assets: z
      .array(
        z
          .object({
            ...legacyId,
            name: str,
            type: str,
            status: z.enum(["active", "needs_attention", "resting", "sold"]),
            quantity: real,
            acquiredDate: day,
            value: real,
            nextServiceDate: optional,
            responsibleContactId: optional,
            notes: str,
          })
          .strict(),
      )
      .max(2000),
    logs: z
      .array(
        z
          .object({
            ...legacyId,
            date: day,
            title: str,
            category: str,
            linkedAssetId: str,
            notes: str,
          })
          .strict(),
      )
      .max(2000),
    reminders: z
      .array(
        z
          .object({
            ...legacyId,
            title: str,
            dueDate: day,
            repeat: z.enum([
              "One time",
              "None",
              "Daily",
              "Every 2 days",
              "Twice weekly",
              "Weekly",
              "Monthly",
            ]),
            relatedTo: str,
            status: z.enum(["open", "done"]),
          })
          .strict(),
      )
      .max(2000),
    contacts: z
      .array(
        z
          .object({
            ...legacyId,
            name: str,
            role: z.enum(["customer", "supplier", "helper", "lender", "other"]),
            phone: str,
            location: str,
            notes: str,
          })
          .strict(),
      )
      .max(2000),
    budgets: z
      .array(
        z
          .object({
            ...legacyId,
            type: z.enum(["income", "expense"]),
            category: str,
            monthlyLimit: real,
            notes: str,
          })
          .strict(),
      )
      .max(2000),
    auditEvents: z
      .array(
        z
          .object({
            ...legacyId,
            at: z.string().datetime(),
            actor: str,
            action: str,
            entity: str,
            entityId: id,
            summary: str,
          })
          .strict(),
      )
      .max(10000),
    settings: z
      .object({
        lowCashReserve: real,
        monthlySavingsTarget: real,
        dataSteward: str,
        checklistDate: day,
        closingChecklist: z
          .array(
            z.object({ ...legacyId, label: str, done: z.boolean() }).strict(),
          )
          .max(30),
      })
      .strict(),
  })
  .strict();
export type Reconciliation = Record<string, string>;
export function partialTransactions(
  raw: string,
): { id: string; description: string; amount: number }[] {
  const input = parseJson(raw);
  if ((input as { schemaVersion?: number })?.schemaVersion === 3) return [];
  const old = legacySchema.parse(input);
  return old.transactions
    .filter((t) => t.status === "partial")
    .map(({ id, description, amount }) => ({ id, description, amount }));
}
function scaled(value: number, scale: 2 | 3) {
  return decimal(String(value), scale, value < 0);
}
export function migrate(
  raw: string,
  reconciled: Reconciliation = {},
): Workspace {
  const input = parseJson(raw);
  if ((input as { schemaVersion?: number })?.schemaVersion === 3)
    return validateWorkspace(input);
  const old = legacySchema.parse(input);
  const { mode: oldMode, ...profile } = old.profile;
  const transactions = old.transactions.map((t) => {
    const { amount, status, ...fields } = t;
    const amountCents = scaled(amount, 2);
    let openingPaidCents = status === "paid" ? amountCents : 0;
    if (status === "partial") {
      if (!Object.hasOwn(reconciled, t.id))
        throw new LedgerError(
          `Reconcile the actual amount already paid for ${t.description}. The old partial label did not store it.`,
        );
      openingPaidCents = decimal(reconciled[t.id], 2);
      if (openingPaidCents <= 0 || openingPaidCents >= amountCents)
        throw new LedgerError(
          "A reconciled partial payment must be greater than zero and less than the total.",
        );
    }
    return {
      ...fields,
      contactId: t.contactId ?? "",
      version: 1,
      amountCents,
      openingPaidCents,
    };
  });
  const movements = old.movements.map(({ change, ...m }) => ({
    ...m,
    deltaMilli: scaled(change, 3),
  }));
  const inventory = old.inventory.map(
    ({ quantity, reorderLevel, unitCost, ...i }) => ({
      ...i,
      version: 1,
      supplierId: i.supplierId ?? "",
      openingMilli:
        scaled(quantity, 3) -
        movements
          .filter((m) => m.itemId === i.id)
          .reduce((s, m) => s + m.deltaMilli, 0),
      reorderMilli: scaled(reorderLevel, 3),
      unitCostCents: scaled(unitCost, 2),
    }),
  );
  const assets = old.assets.map(({ quantity, value, ...a }) => ({
    ...a,
    version: 1,
    quantityMilli: scaled(quantity, 3),
    valueCents: scaled(value, 2),
    nextServiceDate: a.nextServiceDate ?? "",
    responsibleContactId: a.responsibleContactId ?? "",
  }));
  return validateWorkspace({
    schemaVersion: 3,
    revision: 0,
    workspaceId: crypto.randomUUID(),
    profile,
    transactions,
    payments: [],
    inventory,
    movements,
    assets,
    contacts: old.contacts.map((c) => ({ ...c, version: 1 })),
    logs: old.logs.map((l) => ({ ...l, version: 1 })),
    reminders: old.reminders.map((r) => ({
      ...r,
      repeat: r.repeat === "One time" ? "None" : r.repeat,
      version: 1,
      parentId: "",
      anchorDay: Number(r.dueDate.slice(8)),
      repeatStep: 0,
    })),
    budgets: old.budgets.map(({ monthlyLimit, ...b }) => ({
      ...b,
      version: 1,
      monthlyLimitCents: scaled(monthlyLimit, 2),
    })),
    auditEvents: [
      ...old.auditEvents,
      {
        id: crypto.randomUUID(),
        at: new Date().toISOString(),
        actor: old.settings.dataSteward,
        action: "migration",
        entity: "workspace",
        entityId: "local",
        summary: `Reviewed schema 2 migration. Prior mode: ${oldMode}. Prior paid amounts are opening settlements with unknown payment dates; stock opening is reconstructed from current quantity minus preserved movements. Prior recurring ancestry is unknown.`,
      },
    ],
    settings: {
      lowCashReserveCents: scaled(old.settings.lowCashReserve, 2),
      monthlySavingsTargetCents: scaled(old.settings.monthlySavingsTarget, 2),
      dataSteward: old.settings.dataSteward,
      checklistLabels: old.settings.closingChecklist.map((t) => t.label),
    },
    closings: [
      {
        id: crypto.randomUUID(),
        date: old.settings.checklistDate,
        tasks: old.settings.closingChecklist,
      },
    ],
  });
}
export function createWorkspace(
  operation: OperationType = "pig_raising",
  sample = false,
): Workspace {
  const old = createInitialLedger(operation);
  // Templates describe a business. Fictional financial and stock records are opt-in.
  if (!sample) {
    old.transactions = [];
    old.inventory = [];
    old.movements = [];
    old.assets = [];
    old.logs = [];
    old.reminders = [];
    old.contacts = [];
    old.budgets = [];
    old.auditEvents = [];
  }
  old.settings.checklistDate = localDay();
  const workspace = migrate(JSON.stringify(old));
  workspace.auditEvents = [
    {
      id: crypto.randomUUID(),
      at: new Date().toISOString(),
      actor: workspace.settings.dataSteward,
      action: "initialized",
      entity: "workspace",
      entityId: "local",
      summary: sample
        ? "Created fictional practice records from a selected template."
        : "Created an empty local workspace with template checklist labels.",
    },
  ];
  return validateWorkspace(workspace);
}
// Used in tests and review tools; a migrated amount must still satisfy the V3 bounds.
export const validateOpeningPayment = (value: unknown) => cents.parse(value);
