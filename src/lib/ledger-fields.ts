import {
  decimal,
  localDay,
  type Entity,
  type EntityRecord,
  type Workspace,
} from "./ledger-schema";
export type Field = {
  key: string;
  label: string;
  kind?: "textarea" | "date" | "money" | "quantity" | "select";
  options?: string[];
  reference?: "contacts" | "assets";
  required?: boolean;
};
const note: Field = { key: "notes", label: "Notes", kind: "textarea" };
const date: Field = {
  key: "date",
  label: "Date",
  kind: "date",
  required: true,
};
const category: Field = { key: "category", label: "Category", required: true };
export const fields: Record<Entity, Field[]> = {
  contacts: [
    { key: "name", label: "Name", required: true },
    {
      key: "role",
      label: "Role",
      kind: "select",
      options: ["customer", "supplier", "helper", "lender", "other"],
    },
    { key: "phone", label: "Phone" },
    { key: "location", label: "Location" },
    note,
  ],
  transactions: [
    date,
    {
      key: "type",
      label: "Direction",
      kind: "select",
      options: ["income", "expense"],
    },
    category,
    { key: "description", label: "Description", required: true },
    {
      key: "amountCents",
      label: "Total amount",
      kind: "money",
      required: true,
    },
    { key: "party", label: "Counterparty label" },
    {
      key: "contactId",
      label: "Contact",
      kind: "select",
      reference: "contacts",
    },
    note,
  ],
  inventory: [
    { key: "name", label: "Name", required: true },
    category,
    { key: "unit", label: "Unit (kg, pieces, litres)", required: true },
    {
      key: "openingMilli",
      label: "Opening quantity",
      kind: "quantity",
      required: true,
    },
    {
      key: "reorderMilli",
      label: "Reorder at or below",
      kind: "quantity",
      required: true,
    },
    { key: "unitCostCents", label: "Unit cost", kind: "money", required: true },
    {
      key: "supplierId",
      label: "Supplier",
      kind: "select",
      reference: "contacts",
    },
    note,
  ],
  assets: [
    { key: "name", label: "Name", required: true },
    { key: "type", label: "Asset type", required: true },
    {
      key: "status",
      label: "Status",
      kind: "select",
      options: ["active", "needs_attention", "resting", "sold"],
    },
    {
      key: "quantityMilli",
      label: "Quantity",
      kind: "quantity",
      required: true,
    },
    {
      key: "acquiredDate",
      label: "Acquired date",
      kind: "date",
      required: true,
    },
    {
      key: "valueCents",
      label: "Recorded value",
      kind: "money",
      required: true,
    },
    { key: "nextServiceDate", label: "Next service date", kind: "date" },
    {
      key: "responsibleContactId",
      label: "Responsible contact",
      kind: "select",
      reference: "contacts",
    },
    note,
  ],
  logs: [
    date,
    { key: "title", label: "Title", required: true },
    category,
    {
      key: "linkedAssetId",
      label: "Related asset",
      kind: "select",
      reference: "assets",
    },
    note,
  ],
  reminders: [
    { key: "title", label: "Title", required: true },
    { key: "dueDate", label: "Due date", kind: "date", required: true },
    {
      key: "repeat",
      label: "Repeat",
      kind: "select",
      options: [
        "None",
        "Daily",
        "Every 2 days",
        "Twice weekly",
        "Weekly",
        "Monthly",
      ],
    },
    { key: "relatedTo", label: "Related work" },
  ],
  budgets: [
    {
      key: "type",
      label: "Direction",
      kind: "select",
      options: ["expense", "income"],
    },
    category,
    {
      key: "monthlyLimitCents",
      label: "Monthly target",
      kind: "money",
      required: true,
    },
    note,
  ],
};
export const labels: Record<Entity, string> = {
  contacts: "People",
  transactions: "Money",
  inventory: "Inventory",
  assets: "Assets",
  logs: "Daily log",
  reminders: "Reminders",
  budgets: "Budgets",
};
export function initialDraft(
  definitions: Field[],
  row?: EntityRecord | Record<string, unknown>,
): Record<string, string> {
  const data = row as Record<string, unknown> | undefined;
  return Object.fromEntries(
    definitions.map((field) => {
      let value = data?.[field.key];
      if (
        value !== undefined &&
        (field.kind === "money" || field.kind === "quantity")
      )
        value = (Number(value) / (field.kind === "money" ? 100 : 1000)).toFixed(
          field.kind === "money" ? 2 : 3,
        );
      if (value === undefined)
        value =
          field.kind === "select"
            ? (field.options?.[0] ?? "")
            : field.kind === "date" && field.required
              ? localDay()
              : field.kind === "money" || field.kind === "quantity"
                ? "0"
                : "";
      return [field.key, String(value)];
    }),
  );
}
export function parseDraft(
  definitions: Field[],
  draft: Record<string, string>,
): Record<string, unknown> {
  return Object.fromEntries(
    definitions.map((f) => [
      f.key,
      f.kind === "money"
        ? decimal(draft[f.key], 2)
        : f.kind === "quantity"
          ? decimal(draft[f.key], 3, f.key === "deltaMilli")
          : draft[f.key].trim(),
    ]),
  );
}
export const paymentFields: Field[] = [
  date,
  {
    key: "amountCents",
    label: "Payment amount",
    kind: "money",
    required: true,
  },
  note,
];
export const movementFields: Field[] = [
  date,
  {
    key: "deltaMilli",
    label: "Quantity change (negative to remove)",
    kind: "quantity",
    required: true,
  },
  { key: "reason", label: "Reason", required: true },
  note,
];
export const profileFields: Field[] = [
  { key: "name", label: "Business name", required: true },
  { key: "ownerName", label: "Owner name", required: true },
  { key: "location", label: "Location" },
  {
    key: "currency",
    label: "Currency",
    kind: "select",
    options: ["USD", "PHP", "EUR", "GBP"],
  },
  {
    key: "operationType",
    label: "Operation",
    kind: "select",
    options: [
      "pig_raising",
      "rice_mill",
      "crop_farming",
      "food_stand",
      "custom",
    ],
  },
];
export const settingsFields: Field[] = [
  {
    key: "lowCashReserveCents",
    label: "Cash reserve target",
    kind: "money",
    required: true,
  },
  {
    key: "monthlySavingsTargetCents",
    label: "Monthly savings target",
    kind: "money",
    required: true,
  },
  {
    key: "dataSteward",
    label: "Name shown in activity history",
    required: true,
  },
  {
    key: "checklistLabels",
    label: "Closing checklist (one task per line)",
    kind: "textarea",
  },
];
export function recordTitle(row: EntityRecord): string {
  return "name" in row
    ? row.name
    : "description" in row
      ? row.description
      : "title" in row
        ? row.title
        : row.category;
}
export function referenceOptions(w: Workspace, field: Field) {
  return field.reference
    ? w[field.reference].map((r) => ({ id: r.id, name: r.name }))
    : [];
}
