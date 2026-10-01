export type BusinessMode =
  | "simple_local"
  | "growing_local"
  | "small_enterprise";

export type OperationType =
  | "pig_raising"
  | "rice_mill"
  | "crop_farming"
  | "food_stand"
  | "custom";

export type TransactionType = "income" | "expense";
export type PaymentStatus = "paid" | "owed" | "partial";
export type AssetStatus = "active" | "needs_attention" | "resting" | "sold";
export type ReminderStatus = "open" | "done";
export type ContactRole =
  | "customer"
  | "supplier"
  | "helper"
  | "lender"
  | "other";
export type BudgetType = "income" | "expense";

export const LEDGER_SCHEMA_VERSION = 2;

export type BusinessProfile = {
  name: string;
  ownerName: string;
  location: string;
  currency: string;
  mode: BusinessMode;
  operationType: OperationType;
};

export type Transaction = {
  id: string;
  date: string;
  type: TransactionType;
  category: string;
  description: string;
  amount: number;
  party: string;
  contactId?: string;
  status: PaymentStatus;
  notes: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  category: string;
  unit: string;
  quantity: number;
  reorderLevel: number;
  unitCost: number;
  supplierId?: string;
  notes: string;
};

export type InventoryMovement = {
  id: string;
  itemId: string;
  date: string;
  change: number;
  reason: string;
  notes: string;
};

export type Asset = {
  id: string;
  name: string;
  type: string;
  status: AssetStatus;
  quantity: number;
  acquiredDate: string;
  value: number;
  nextServiceDate?: string;
  responsibleContactId?: string;
  notes: string;
};

export type DailyLog = {
  id: string;
  date: string;
  title: string;
  category: string;
  linkedAssetId: string;
  notes: string;
};

export type Reminder = {
  id: string;
  title: string;
  dueDate: string;
  repeat: string;
  relatedTo: string;
  status: ReminderStatus;
};

export type Contact = {
  id: string;
  name: string;
  role: ContactRole;
  phone: string;
  location: string;
  notes: string;
};

export type Budget = {
  id: string;
  type: BudgetType;
  category: string;
  monthlyLimit: number;
  notes: string;
};

export type AuditEvent = {
  id: string;
  at: string;
  actor: string;
  action: string;
  entity: string;
  entityId: string;
  summary: string;
};

export type ClosingTask = {
  id: string;
  label: string;
  done: boolean;
};

export type LedgerSettings = {
  lowCashReserve: number;
  monthlySavingsTarget: number;
  dataSteward: string;
  checklistDate: string;
  closingChecklist: ClosingTask[];
};

export type LedgerData = {
  schemaVersion: number;
  profile: BusinessProfile;
  transactions: Transaction[];
  inventory: InventoryItem[];
  movements: InventoryMovement[];
  assets: Asset[];
  logs: DailyLog[];
  reminders: Reminder[];
  contacts: Contact[];
  budgets: Budget[];
  auditEvents: AuditEvent[];
  settings: LedgerSettings;
};

export type OperationTemplate = {
  id: OperationType;
  label: string;
  shortLabel: string;
  description: string;
  starterProfileName: string;
  logCategories: string[];
  transactionCategories: {
    income: string[];
    expense: string[];
  };
  inventory: Omit<InventoryItem, "id">[];
  assets: Omit<Asset, "id">[];
  reminders: Omit<Reminder, "id">[];
  contacts: Omit<Contact, "id">[];
  budgets: Omit<Budget, "id">[];
  closingChecklist: string[];
};

export const todayIso = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const addDays = (days: number) => {
  const date = new Date(`${todayIso()}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const operationTemplates: OperationTemplate[] = [
  {
    id: "pig_raising",
    label: "Pig Raising",
    shortLabel: "Pigs",
    description: "A few animals, feed, medicine, sale weights, and daily care.",
    starterProfileName: "Community Pig Pen",
    logCategories: [
      "Feeding",
      "Cleaning",
      "Health check",
      "Weight note",
      "Sale prep",
    ],
    transactionCategories: {
      income: ["Pig sale", "Manure sale", "Deposit", "Other income"],
      expense: [
        "Feed",
        "Medicine",
        "Transport",
        "Water",
        "Shelter repair",
        "Other expense",
      ],
    },
    inventory: [
      {
        name: "Pig feed",
        category: "Feed",
        unit: "kg",
        quantity: 125,
        reorderLevel: 35,
        unitCost: 0.45,
        notes: "Main daily feed stock.",
      },
      {
        name: "Medicine",
        category: "Health",
        unit: "doses",
        quantity: 8,
        reorderLevel: 3,
        unitCost: 2,
        notes: "Keep dry and out of heat.",
      },
      {
        name: "Disinfectant",
        category: "Cleaning",
        unit: "liters",
        quantity: 6,
        reorderLevel: 2,
        unitCost: 1.5,
        notes: "Used after pen cleaning.",
      },
    ],
    assets: [
      {
        name: "Grower batch",
        type: "Animals",
        status: "active",
        quantity: 6,
        acquiredDate: addDays(-28),
        value: 360,
        nextServiceDate: addDays(6),
        notes: "Bought young, sell together if prices are good.",
      },
      {
        name: "Pig pen",
        type: "Shelter",
        status: "active",
        quantity: 1,
        acquiredDate: addDays(-120),
        value: 180,
        nextServiceDate: addDays(10),
        notes: "Check drainage during rain.",
      },
    ],
    reminders: [
      {
        title: "Morning feed and water",
        dueDate: todayIso(),
        repeat: "Daily",
        relatedTo: "Grower batch",
        status: "open",
      },
      {
        title: "Clean pen floor",
        dueDate: addDays(1),
        repeat: "Every 2 days",
        relatedTo: "Pig pen",
        status: "open",
      },
      {
        title: "Check medicine stock",
        dueDate: addDays(4),
        repeat: "Weekly",
        relatedTo: "Medicine",
        status: "open",
      },
    ],
    contacts: [
      {
        name: "Feed supplier",
        role: "supplier",
        phone: "",
        location: "Market road",
        notes: "Ask about bulk feed price before stock runs low.",
      },
      {
        name: "Local buyer",
        role: "customer",
        phone: "",
        location: "Nearby town",
        notes: "Usually buys when animals reach market weight.",
      },
    ],
    budgets: [
      {
        type: "expense",
        category: "Feed",
        monthlyLimit: 120,
        notes: "Watch this closely because feed drives most cost.",
      },
      {
        type: "income",
        category: "Pig sale",
        monthlyLimit: 220,
        notes: "Target sales after batch reaches weight.",
      },
    ],
    closingChecklist: [
      "Animals fed and water checked",
      "Cash counted",
      "Feed level recorded",
      "Pen condition noted",
    ],
  },
  {
    id: "rice_mill",
    label: "Rice Mill",
    shortLabel: "Mill",
    description:
      "Small milling jobs, fuel, sacks, maintenance, and fees collected.",
    starterProfileName: "Village Rice Mill",
    logCategories: [
      "Milling job",
      "Fuel use",
      "Cleaning",
      "Maintenance",
      "Customer pickup",
    ],
    transactionCategories: {
      income: [
        "Milling fee",
        "Bran sale",
        "Husk sale",
        "Deposit",
        "Other income",
      ],
      expense: [
        "Fuel",
        "Machine oil",
        "Spare part",
        "Sacks",
        "Repair labor",
        "Other expense",
      ],
    },
    inventory: [
      {
        name: "Diesel",
        category: "Fuel",
        unit: "liters",
        quantity: 42,
        reorderLevel: 15,
        unitCost: 1.2,
        notes: "Track daily use before and after jobs.",
      },
      {
        name: "Empty sacks",
        category: "Packing",
        unit: "sacks",
        quantity: 58,
        reorderLevel: 20,
        unitCost: 0.15,
        notes: "For customer rice and bran.",
      },
      {
        name: "Machine oil",
        category: "Maintenance",
        unit: "liters",
        quantity: 4,
        reorderLevel: 2,
        unitCost: 3,
        notes: "Use after heavy milling days.",
      },
    ],
    assets: [
      {
        name: "Rice milling machine",
        type: "Machine",
        status: "active",
        quantity: 1,
        acquiredDate: addDays(-300),
        value: 1400,
        nextServiceDate: addDays(7),
        notes: "Listen for belt noise before opening.",
      },
      {
        name: "Backup belt",
        type: "Spare part",
        status: "active",
        quantity: 2,
        acquiredDate: addDays(-45),
        value: 38,
        nextServiceDate: addDays(30),
        notes: "Stored near the machine room.",
      },
    ],
    reminders: [
      {
        title: "Record fuel level",
        dueDate: todayIso(),
        repeat: "Daily",
        relatedTo: "Diesel",
        status: "open",
      },
      {
        title: "Clean mill screens",
        dueDate: addDays(2),
        repeat: "Twice weekly",
        relatedTo: "Rice milling machine",
        status: "open",
      },
      {
        title: "Oil moving parts",
        dueDate: addDays(5),
        repeat: "Weekly",
        relatedTo: "Machine oil",
        status: "open",
      },
    ],
    contacts: [
      {
        name: "Fuel seller",
        role: "supplier",
        phone: "",
        location: "Main road",
        notes: "Compare price before refill.",
      },
      {
        name: "Rice farmer group",
        role: "customer",
        phone: "",
        location: "Village center",
        notes: "Often brings several milling jobs together.",
      },
    ],
    budgets: [
      {
        type: "expense",
        category: "Fuel",
        monthlyLimit: 160,
        notes: "Fuel use should match milling volume.",
      },
      {
        type: "income",
        category: "Milling fee",
        monthlyLimit: 260,
        notes: "Monthly target from milling services.",
      },
    ],
    closingChecklist: [
      "Fuel level recorded",
      "Machine cleaned",
      "Customer rice tagged",
      "Cash and unpaid jobs checked",
    ],
  },
  {
    id: "crop_farming",
    label: "Crop Farming",
    shortLabel: "Crops",
    description:
      "Seeds, fertilizer, water, harvests, field work, and market sales.",
    starterProfileName: "Small Field Operation",
    logCategories: [
      "Planting",
      "Watering",
      "Weeding",
      "Harvest",
      "Market trip",
    ],
    transactionCategories: {
      income: ["Crop sale", "Advance payment", "Seedling sale", "Other income"],
      expense: [
        "Seed",
        "Fertilizer",
        "Water",
        "Transport",
        "Labor help",
        "Other expense",
      ],
    },
    inventory: [
      {
        name: "Seed",
        category: "Inputs",
        unit: "kg",
        quantity: 18,
        reorderLevel: 6,
        unitCost: 1.1,
        notes: "Keep sealed until planting.",
      },
      {
        name: "Fertilizer",
        category: "Inputs",
        unit: "kg",
        quantity: 80,
        reorderLevel: 25,
        unitCost: 0.65,
        notes: "Record by field.",
      },
      {
        name: "Harvest bags",
        category: "Packing",
        unit: "bags",
        quantity: 34,
        reorderLevel: 12,
        unitCost: 0.2,
        notes: "Used for market days.",
      },
    ],
    assets: [
      {
        name: "Main field",
        type: "Field",
        status: "active",
        quantity: 1,
        acquiredDate: addDays(-210),
        value: 0,
        nextServiceDate: addDays(14),
        notes: "Quarter hectare near the road.",
      },
      {
        name: "Water pump",
        type: "Equipment",
        status: "needs_attention",
        quantity: 1,
        acquiredDate: addDays(-180),
        value: 260,
        nextServiceDate: addDays(2),
        notes: "Check hose seal.",
      },
    ],
    reminders: [
      {
        title: "Check field moisture",
        dueDate: todayIso(),
        repeat: "Daily",
        relatedTo: "Main field",
        status: "open",
      },
      {
        title: "Inspect pump hose",
        dueDate: addDays(1),
        repeat: "Weekly",
        relatedTo: "Water pump",
        status: "open",
      },
    ],
    contacts: [
      {
        name: "Seed shop",
        role: "supplier",
        phone: "",
        location: "Market",
        notes: "Ask what varieties are available before planting.",
      },
      {
        name: "Market buyer",
        role: "customer",
        phone: "",
        location: "Town market",
        notes: "Call before large harvest days.",
      },
    ],
    budgets: [
      {
        type: "expense",
        category: "Fertilizer",
        monthlyLimit: 140,
        notes: "Keep fertilizer cost tied to field plan.",
      },
      {
        type: "income",
        category: "Crop sale",
        monthlyLimit: 240,
        notes: "Target for regular market sales.",
      },
    ],
    closingChecklist: [
      "Field condition recorded",
      "Water or pump status checked",
      "Input stock counted",
      "Market cash counted",
    ],
  },
  {
    id: "food_stand",
    label: "Food Stand",
    shortLabel: "Stand",
    description:
      "Ingredients, daily sales, fuel, packaging, and prepared stock.",
    starterProfileName: "Roadside Food Stand",
    logCategories: [
      "Prep",
      "Cooking",
      "Stock count",
      "Market buy",
      "Closing count",
    ],
    transactionCategories: {
      income: ["Food sale", "Drink sale", "Catering order", "Other income"],
      expense: [
        "Ingredients",
        "Cooking fuel",
        "Packaging",
        "Transport",
        "Market fee",
        "Other expense",
      ],
    },
    inventory: [
      {
        name: "Cooking oil",
        category: "Ingredient",
        unit: "liters",
        quantity: 9,
        reorderLevel: 3,
        unitCost: 2.2,
        notes: "Use first-in first-out.",
      },
      {
        name: "Rice",
        category: "Ingredient",
        unit: "kg",
        quantity: 38,
        reorderLevel: 12,
        unitCost: 0.8,
        notes: "Main meal base.",
      },
      {
        name: "Takeaway boxes",
        category: "Packaging",
        unit: "boxes",
        quantity: 75,
        reorderLevel: 25,
        unitCost: 0.08,
        notes: "Count at closing.",
      },
    ],
    assets: [
      {
        name: "Cooking stall",
        type: "Stand",
        status: "active",
        quantity: 1,
        acquiredDate: addDays(-90),
        value: 220,
        nextServiceDate: addDays(12),
        notes: "Shared family setup.",
      },
      {
        name: "Gas burner",
        type: "Equipment",
        status: "active",
        quantity: 2,
        acquiredDate: addDays(-75),
        value: 90,
        nextServiceDate: addDays(3),
        notes: "Clean at closing.",
      },
    ],
    reminders: [
      {
        title: "Opening stock count",
        dueDate: todayIso(),
        repeat: "Daily",
        relatedTo: "Ingredients",
        status: "open",
      },
      {
        title: "Closing cash count",
        dueDate: todayIso(),
        repeat: "Daily",
        relatedTo: "Cash box",
        status: "open",
      },
    ],
    contacts: [
      {
        name: "Ingredient vendor",
        role: "supplier",
        phone: "",
        location: "Morning market",
        notes: "Buy early for better prices.",
      },
      {
        name: "Regular customer",
        role: "customer",
        phone: "",
        location: "Bus stop",
        notes: "Often asks about catering orders.",
      },
    ],
    budgets: [
      {
        type: "expense",
        category: "Ingredients",
        monthlyLimit: 180,
        notes: "Compare against daily sales.",
      },
      {
        type: "income",
        category: "Food sale",
        monthlyLimit: 320,
        notes: "Daily sales target rollup.",
      },
    ],
    closingChecklist: [
      "Prepared stock counted",
      "Cash counted",
      "Ingredients stored",
      "Burners turned off",
    ],
  },
  {
    id: "custom",
    label: "Custom Local Operation",
    shortLabel: "Custom",
    description: "A plain ledger for any small local operation.",
    starterProfileName: "Local Operation",
    logCategories: [
      "Work done",
      "Stock count",
      "Maintenance",
      "Customer note",
      "Other",
    ],
    transactionCategories: {
      income: ["Sale", "Service fee", "Deposit", "Other income"],
      expense: [
        "Stock purchase",
        "Transport",
        "Repair",
        "Fuel",
        "Other expense",
      ],
    },
    inventory: [
      {
        name: "Main stock",
        category: "Stock",
        unit: "units",
        quantity: 20,
        reorderLevel: 5,
        unitCost: 1,
        notes: "Rename this item for the operation.",
      },
    ],
    assets: [
      {
        name: "Main equipment",
        type: "Equipment",
        status: "active",
        quantity: 1,
        acquiredDate: addDays(-30),
        value: 100,
        nextServiceDate: addDays(14),
        notes: "Rename this asset for the operation.",
      },
    ],
    reminders: [
      {
        title: "Daily closing note",
        dueDate: todayIso(),
        repeat: "Daily",
        relatedTo: "Ledger",
        status: "open",
      },
    ],
    contacts: [
      {
        name: "Main supplier",
        role: "supplier",
        phone: "",
        location: "Local market",
        notes: "Replace with a real supplier.",
      },
    ],
    budgets: [
      {
        type: "expense",
        category: "Stock purchase",
        monthlyLimit: 100,
        notes: "Starter budget to adjust.",
      },
    ],
    closingChecklist: ["Cash counted", "Stock checked", "Work note added"],
  },
];

export const getTemplate = (operationType: OperationType) =>
  operationTemplates.find((template) => template.id === operationType) ??
  operationTemplates[0];

const withIds = <T extends object>(prefix: string, rows: T[]) =>
  rows.map((row, index) => ({ id: `${prefix}-${index + 1}`, ...row }));

export const createInitialLedger = (
  operationType: OperationType = "pig_raising",
): LedgerData => {
  const template = getTemplate(operationType);

  return {
    schemaVersion: LEDGER_SCHEMA_VERSION,
    profile: {
      name: template.starterProfileName,
      ownerName: "Owner",
      location: "Local community",
      currency: "USD",
      mode: "simple_local",
      operationType,
    },
    transactions: [
      {
        id: "txn-1",
        date: todayIso(),
        type: "expense",
        category: template.transactionCategories.expense[0],
        description: "Starter stock purchase",
        amount: 45,
        party: "Supplier",
        status: "paid",
        notes: "Replace with the first real purchase.",
      },
      {
        id: "txn-2",
        date: addDays(-1),
        type: "income",
        category: template.transactionCategories.income[0],
        description: "Small sale or fee collected",
        amount: 72,
        party: "Customer",
        status: "paid",
        notes: "Example income entry.",
      },
    ],
    inventory: withIds("inv", template.inventory),
    movements: [],
    assets: withIds("asset", template.assets),
    logs: [
      {
        id: "log-1",
        date: todayIso(),
        title: template.logCategories[0],
        category: template.logCategories[0],
        linkedAssetId: "",
        notes: "Started today's record.",
      },
    ],
    reminders: withIds("reminder", template.reminders),
    contacts: withIds("contact", template.contacts),
    budgets: withIds("budget", template.budgets),
    auditEvents: [
      {
        id: "audit-1",
        at: new Date().toISOString(),
        actor: "Owner",
        action: "initialized",
        entity: "ledger",
        entityId: "local",
        summary: `Created ${template.label} starter ledger.`,
      },
    ],
    settings: {
      lowCashReserve: 50,
      monthlySavingsTarget: 25,
      dataSteward: "Owner",
      checklistDate: todayIso(),
      closingChecklist: template.closingChecklist.map((label, index) => ({
        id: `task-${index + 1}`,
        label,
        done: false,
      })),
    },
  };
};
