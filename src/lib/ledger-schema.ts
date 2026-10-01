import { z } from "zod";

export const MAX_BYTES = 8 * 1024 * 1024;
export class LedgerError extends Error {
  constructor(
    message: string,
    public readonly code = "invalid",
  ) {
    super(message);
  }
}
export const text = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[^\u0000-\u001f\u007f]*$/);
const optionalText = z
  .string()
  .trim()
  .max(160)
  .regex(/^[^\u0000-\u001f\u007f]*$/);
const notes = z
  .string()
  .trim()
  .max(2000)
  .regex(/^[^\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]*$/);
export const id = z
  .string()
  .min(1)
  .max(100)
  .regex(/^[A-Za-z0-9_-]+$/);
const reference = z.union([id, z.literal("")]);
export const day = z
  .string()
  .regex(/^20\d{2}-\d{2}-\d{2}$/)
  .refine((value) => {
    const date = new Date(`${value}T12:00:00Z`);
    return (
      !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
    );
  }, "Use a real date between 2000 and 2099");
const optionalDay = z.union([day, z.literal("")]);
export const cents = z.number().int().min(0).max(1_000_000_000);
export const milli = z.number().int().min(0).max(1_000_000_000);
const base = {
  id,
  version: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
};
export const contactSchema = z
  .object({
    ...base,
    name: text,
    role: z.enum(["customer", "supplier", "helper", "lender", "other"]),
    phone: optionalText,
    location: optionalText,
    notes,
  })
  .strict();
export const transactionSchema = z
  .object({
    ...base,
    date: day,
    type: z.enum(["income", "expense"]),
    category: text,
    description: text,
    amountCents: cents.refine((n) => n > 0),
    openingPaidCents: cents,
    party: optionalText,
    contactId: reference,
    notes,
  })
  .strict();
export const paymentSchema = z
  .object({
    id,
    transactionId: id,
    date: day,
    amountCents: cents.refine((n) => n > 0),
    notes,
  })
  .strict();
export const inventorySchema = z
  .object({
    ...base,
    name: text,
    category: text,
    unit: text,
    openingMilli: milli,
    reorderMilli: milli,
    unitCostCents: cents,
    supplierId: reference,
    notes,
  })
  .strict();
export const movementSchema = z
  .object({
    id,
    itemId: id,
    date: day,
    deltaMilli: z
      .number()
      .int()
      .min(-1_000_000_000)
      .max(1_000_000_000)
      .refine((n) => n !== 0),
    reason: text,
    notes,
  })
  .strict();
export const assetSchema = z
  .object({
    ...base,
    name: text,
    type: text,
    status: z.enum(["active", "needs_attention", "resting", "sold"]),
    quantityMilli: milli.refine((n) => n > 0),
    acquiredDate: day,
    valueCents: cents,
    nextServiceDate: optionalDay,
    responsibleContactId: reference,
    notes,
  })
  .strict();
export const logSchema = z
  .object({
    ...base,
    date: day,
    title: text,
    category: text,
    linkedAssetId: reference,
    notes,
  })
  .strict();
export const reminderSchema = z
  .object({
    ...base,
    title: text,
    dueDate: day,
    repeat: z.enum([
      "None",
      "Daily",
      "Every 2 days",
      "Twice weekly",
      "Weekly",
      "Monthly",
    ]),
    relatedTo: optionalText,
    status: z.enum(["open", "done"]),
    parentId: reference,
    anchorDay: z.number().int().min(1).max(31),
    repeatStep: z.number().int().min(0).max(1),
  })
  .strict();
export const budgetSchema = z
  .object({
    ...base,
    type: z.enum(["income", "expense"]),
    category: text,
    monthlyLimitCents: cents,
    notes,
  })
  .strict();
export const profileSchema = z
  .object({
    name: text,
    ownerName: text,
    location: optionalText,
    currency: z.enum(["USD", "PHP", "EUR", "GBP"]),
    operationType: z.enum([
      "pig_raising",
      "rice_mill",
      "crop_farming",
      "food_stand",
      "custom",
    ]),
  })
  .strict();
export const settingsSchema = z
  .object({
    lowCashReserveCents: cents,
    monthlySavingsTargetCents: cents,
    dataSteward: text,
    checklistLabels: z.array(text).max(30),
  })
  .strict();
const auditSchema = z
  .object({
    id,
    at: z.string().datetime(),
    actor: text,
    action: text,
    entity: text,
    entityId: id,
    summary: notes,
  })
  .strict();
const closingSchema = z
  .object({
    id,
    date: day,
    tasks: z
      .array(z.object({ id, label: text, done: z.boolean() }).strict())
      .max(30),
  })
  .strict();
const rows = <T extends z.ZodTypeAny>(schema: T) => z.array(schema).max(2000);
export const workspaceSchema = z
  .object({
    schemaVersion: z.literal(3),
    revision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    workspaceId: z.string().uuid(),
    profile: profileSchema,
    settings: settingsSchema,
    contacts: rows(contactSchema),
    transactions: rows(transactionSchema),
    payments: rows(paymentSchema),
    inventory: rows(inventorySchema),
    movements: rows(movementSchema),
    assets: rows(assetSchema),
    logs: rows(logSchema),
    reminders: rows(reminderSchema),
    budgets: rows(budgetSchema),
    auditEvents: z.array(auditSchema).max(10000),
    closings: rows(closingSchema),
  })
  .strict();
export type Workspace = z.infer<typeof workspaceSchema>;
export type Entity =
  | "contacts"
  | "transactions"
  | "inventory"
  | "assets"
  | "logs"
  | "reminders"
  | "budgets";
export type EntityRecord = Workspace[Entity][number];
export const entitySchemas = {
  contacts: contactSchema,
  transactions: transactionSchema,
  inventory: inventorySchema,
  assets: assetSchema,
  logs: logSchema,
  reminders: reminderSchema,
  budgets: budgetSchema,
};
export const paid = (w: Workspace, transactionId: string) =>
  (w.transactions.find((t) => t.id === transactionId)?.openingPaidCents ?? 0) +
  w.payments
    .filter((p) => p.transactionId === transactionId)
    .reduce((sum, p) => sum + p.amountCents, 0);
export const quantity = (w: Workspace, itemId: string) =>
  (w.inventory.find((i) => i.id === itemId)?.openingMilli ?? 0) +
  w.movements
    .filter((m) => m.itemId === itemId)
    .reduce((sum, m) => sum + m.deltaMilli, 0);
export const stockValue = (
  quantityMilli: number,
  unitCostCents: number,
): bigint =>
  (BigInt(quantityMilli) * BigInt(unitCostCents) + BigInt(500)) / BigInt(1000);
function requireRef(rows: { id: string }[], key: string, label: string) {
  if (key && !rows.some((row) => row.id === key))
    throw new LedgerError(`${label} references a missing record.`);
}
export function validateWorkspace(input: unknown): Workspace {
  const w = workspaceSchema.parse(input);
  if (new TextEncoder().encode(JSON.stringify(w)).length > MAX_BYTES)
    throw new LedgerError(
      "Workspace exceeds the 8 MiB learning limit. Export and archive before adding records.",
    );
  for (const [key, value] of Object.entries(w))
    if (Array.isArray(value)) {
      const ids = value.map((row) => row.id);
      if (new Set(ids).size !== ids.length)
        throw new LedgerError(`Duplicate identifier in ${key}.`);
    }
  const unique = (values: string[], label: string) => {
    if (new Set(values).size !== values.length)
      throw new LedgerError(`${label} must be unique (ignoring case).`);
  };
  unique(
    w.inventory.map((i) => i.name.toLocaleLowerCase("en-US")),
    "Inventory names",
  );
  unique(
    w.budgets.map((b) => `${b.type}:${b.category.toLocaleLowerCase("en-US")}`),
    "Budget categories per type",
  );
  unique(
    w.closings.map((c) => c.date),
    "Closing dates",
  );
  unique(
    w.reminders.filter((r) => r.parentId).map((r) => r.parentId),
    "Recurring successors",
  );
  for (const t of w.transactions) {
    requireRef(w.contacts, t.contactId, "Transaction contact");
    if (paid(w, t.id) > t.amountCents)
      throw new LedgerError("Payments cannot exceed a transaction amount.");
  }
  for (const p of w.payments) {
    requireRef(w.transactions, p.transactionId, "Payment");
    const t = w.transactions.find((t) => t.id === p.transactionId)!;
    if (p.date < t.date)
      throw new LedgerError("Payment date precedes its transaction.");
  }
  for (const i of w.inventory) {
    requireRef(w.contacts, i.supplierId, "Supplier");
    if (quantity(w, i.id) < 0 || quantity(w, i.id) > 1_000_000_000)
      throw new LedgerError(
        "Stock must stay between zero and 1,000,000 units.",
      );
  }
  for (const m of w.movements)
    requireRef(w.inventory, m.itemId, "Stock movement");
  const totalStockValue = w.inventory.reduce(
    (sum, i) => sum + stockValue(quantity(w, i.id), i.unitCostCents),
    BigInt(0),
  );
  if (totalStockValue > BigInt(1_000_000_000_000))
    throw new LedgerError(
      "Total stock value exceeds the 1,000,000,000,000-cent reporting limit.",
    );
  for (const a of w.assets)
    requireRef(w.contacts, a.responsibleContactId, "Asset contact");
  for (const l of w.logs) requireRef(w.assets, l.linkedAssetId, "Log asset");
  for (const r of w.reminders)
    if (r.parentId) {
      requireRef(w.reminders, r.parentId, "Reminder parent");
      const parent = w.reminders.find((p) => p.id === r.parentId)!;
      if (parent.status !== "done" || parent.dueDate >= r.dueDate)
        throw new LedgerError(
          "Recurring history must progress from a completed earlier occurrence.",
        );
    }
  for (const c of w.closings)
    unique(
      c.tasks.map((t) => t.id),
      "Closing task identifiers",
    );
  return w;
}
export function parseJson(raw: string): unknown {
  if (new TextEncoder().encode(raw).length > MAX_BYTES)
    throw new LedgerError("Import exceeds 8 MiB.");
  try {
    return JSON.parse(raw);
  } catch {
    throw new LedgerError(
      "This file is not valid JSON. Original stored data has not been changed.",
    );
  }
}
export function message(error: unknown): string {
  if (error instanceof z.ZodError)
    return error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "Record"}: ${i.message}`)
      .join("; ");
  return error instanceof Error
    ? error.message
    : "The operation was not accepted.";
}
export function decimal(value: string, scale: 2 | 3, signed = false): number {
  const pattern = new RegExp(
    `^${signed ? "-?" : ""}\\d+(?:\\.\\d{1,${scale}})?$`,
  );
  if (!pattern.test(value.trim()))
    throw new LedgerError(
      `Enter a ${signed ? "signed" : "non-negative"} number with at most ${scale} decimal places.`,
    );
  const clean = value.trim(),
    negative = clean.startsWith("-");
  const [whole, fraction = ""] = clean.replace("-", "").split(".");
  const n = Number(whole) * 10 ** scale + Number(fraction.padEnd(scale, "0"));
  if (!Number.isSafeInteger(n) || n > 1_000_000_000)
    throw new LedgerError("Number exceeds the supported limit.");
  return negative ? -n : n;
}
export function localDay(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function csvCell(value: unknown): string {
  let v = String(value ?? "");
  if (/^[\s]*[=+@-]/.test(v)) v = "'" + v;
  return `"${v.replaceAll('"', '""')}"`;
}
