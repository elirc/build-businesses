"use client";

import {
  Activity,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  Banknote,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  ClipboardCheck,
  Coins,
  DatabaseBackup,
  Download,
  Factory,
  FileText,
  Filter,
  Gauge,
  History,
  Home,
  LayoutDashboard,
  ListChecks,
  LockKeyhole,
  Menu,
  Minus,
  Package,
  PenLine,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  Sprout,
  Store,
  Target,
  TrendingUp,
  Upload,
  UserRound,
  Users,
  Warehouse,
  Wrench,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  type Asset,
  type AssetStatus,
  type AuditEvent,
  type Budget,
  type BudgetType,
  type BusinessMode,
  type Contact,
  type ContactRole,
  createInitialLedger,
  getTemplate,
  type InventoryItem,
  type LedgerSettings,
  type LedgerData,
  LEDGER_SCHEMA_VERSION,
  type OperationType,
  operationTemplates,
  type PaymentStatus,
  type ReminderStatus,
  todayIso,
  type TransactionType,
} from "@/lib/local-business";

type ViewKey =
  | "dashboard"
  | "daily"
  | "money"
  | "inventory"
  | "assets"
  | "people"
  | "reminders"
  | "reports"
  | "planning";

type DraftTransaction = {
  type: TransactionType;
  amount: string;
  category: string;
  description: string;
  party: string;
  contactId: string;
  date: string;
  status: PaymentStatus;
  notes: string;
};

type DraftInventory = {
  name: string;
  category: string;
  unit: string;
  quantity: string;
  reorderLevel: string;
  unitCost: string;
  supplierId: string;
  notes: string;
};

type DraftAsset = {
  name: string;
  type: string;
  status: AssetStatus;
  quantity: string;
  value: string;
  acquiredDate: string;
  nextServiceDate: string;
  responsibleContactId: string;
  notes: string;
};

type DraftLog = {
  title: string;
  category: string;
  linkedAssetId: string;
  date: string;
  notes: string;
};

type DraftReminder = {
  title: string;
  dueDate: string;
  repeat: string;
  relatedTo: string;
};

type DraftContact = {
  name: string;
  role: ContactRole;
  phone: string;
  location: string;
  notes: string;
};

type DraftBudget = {
  type: BudgetType;
  category: string;
  monthlyLimit: string;
  notes: string;
};

type MoneyFilters = {
  query: string;
  type: "all" | TransactionType;
  status: "all" | PaymentStatus;
  startDate: string;
  endDate: string;
};

type LedgerTotals = {
  income: number;
  expenses: number;
  profit: number;
  owed: number;
  cashBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyProfit: number;
  inventoryValue: number;
  assetValue: number;
  reserveGap: number;
  healthScore: number;
  lowStock: InventoryItem[];
  dueReminders: LedgerData["reminders"];
  maintenanceDue: Asset[];
  budgetAlerts: Array<Budget & { actual: number; remaining: number }>;
  dataIssues: string[];
};

const STORAGE_KEY = "local-operation-ledger-v1";

const navItems: Array<{
  key: ViewKey;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "daily", label: "Daily Log", icon: ClipboardList },
  { key: "money", label: "Money", icon: ReceiptText },
  { key: "inventory", label: "Inventory", icon: Package },
  { key: "assets", label: "Assets", icon: Warehouse },
  { key: "people", label: "People", icon: UserRound },
  { key: "reminders", label: "Reminders", icon: Bell },
  { key: "reports", label: "Reports", icon: Gauge },
  { key: "planning", label: "Planning", icon: ClipboardCheck },
];

const operationIcons: Record<OperationType, typeof Factory> = {
  pig_raising: Banknote,
  rice_mill: Factory,
  crop_farming: Sprout,
  food_stand: Store,
  custom: Settings,
};

const modeLabels: Record<BusinessMode, string> = {
  simple_local: "Simple Local",
  growing_local: "Growing",
  small_enterprise: "Small Enterprise",
};

const uid = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const makeAuditEvent = (
  action: string,
  entity: string,
  entityId: string,
  summary: string,
  actor = "Owner",
): AuditEvent => ({
  id: uid("audit"),
  at: new Date().toISOString(),
  actor,
  action,
  entity,
  entityId,
  summary,
});

const withAudit = (
  ledger: LedgerData,
  action: string,
  entity: string,
  entityId: string,
  summary: string,
) => ({
  ...ledger,
  auditEvents: [
    makeAuditEvent(action, entity, entityId, summary, ledger.settings.dataSteward),
    ...ledger.auditEvents,
  ].slice(0, 80),
});

const normalizeLedger = (candidate: unknown): LedgerData => {
  if (!candidate || typeof candidate !== "object") {
    return createInitialLedger();
  }

  const saved = candidate as Partial<LedgerData>;
  const operationType = saved.profile?.operationType ?? "pig_raising";
  const base = createInitialLedger(operationType);
  const settings: LedgerSettings = {
    ...base.settings,
    ...(saved.settings ?? {}),
    closingChecklist:
      saved.settings?.closingChecklist?.length
        ? saved.settings.closingChecklist
        : base.settings.closingChecklist,
    checklistDate: saved.settings?.checklistDate ?? todayIso(),
  };
  const currentChecklist =
    settings.checklistDate === todayIso()
      ? settings.closingChecklist
      : settings.closingChecklist.map((task) => ({ ...task, done: false }));

  return {
    ...base,
    ...saved,
    schemaVersion: LEDGER_SCHEMA_VERSION,
    profile: { ...base.profile, ...(saved.profile ?? {}) },
    transactions: (saved.transactions ?? base.transactions).map((transaction) => ({
      ...transaction,
      contactId: transaction.contactId ?? "",
    })),
    inventory: (saved.inventory ?? base.inventory).map((item) => ({
      ...item,
      unitCost: item.unitCost ?? 0,
      supplierId: item.supplierId ?? "",
    })),
    assets: (saved.assets ?? base.assets).map((asset) => ({
      ...asset,
      nextServiceDate: asset.nextServiceDate ?? "",
      responsibleContactId: asset.responsibleContactId ?? "",
    })),
    movements: saved.movements ?? base.movements,
    logs: saved.logs ?? base.logs,
    reminders: saved.reminders ?? base.reminders,
    contacts: saved.contacts?.length ? saved.contacts : base.contacts,
    budgets: saved.budgets?.length ? saved.budgets : base.budgets,
    auditEvents: saved.auditEvents?.length
      ? saved.auditEvents
      : [
          makeAuditEvent(
            "migrated",
            "ledger",
            "local",
            "Loaded older local data into the current ledger shape.",
            settings.dataSteward,
          ),
        ],
    settings: {
      ...settings,
      checklistDate: todayIso(),
      closingChecklist: currentChecklist,
    },
  };
};

const readStoredLedger = () => {
  if (typeof window === "undefined") {
    return createInitialLedger();
  }

  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return createInitialLedger();
  }

  try {
    return normalizeLedger(JSON.parse(saved));
  } catch {
    return createInitialLedger();
  }
};

const toNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatMoney = (value: number, currency: string) => {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency || "USD"} ${Math.round(value).toLocaleString()}`;
  }
};

const isDueSoon = (date: string) => {
  const due = new Date(`${date}T00:00:00`);
  const today = new Date(`${todayIso()}T00:00:00`);
  const diff = due.getTime() - today.getTime();
  return diff <= 1000 * 60 * 60 * 24 * 2;
};

const isOverdueOrDueSoon = (date?: string) => Boolean(date && isDueSoon(date));

const currentMonthKey = () => todayIso().slice(0, 7);

const repeatDays: Record<string, number> = {
  Daily: 1,
  "Every 2 days": 2,
  "Twice weekly": 4,
  Weekly: 7,
  Monthly: 30,
};

const nextRepeatDate = (date: string, repeat: string) => {
  const days = repeatDays[repeat];
  if (!days) return "";
  const next = new Date(`${date}T00:00:00`);
  next.setDate(next.getDate() + days);
  return next.toISOString().slice(0, 10);
};

const sortByDateDesc = <T extends { date: string }>(rows: T[]) =>
  [...rows].sort((a, b) => b.date.localeCompare(a.date));

const csvCell = (value: string | number | undefined) =>
  `"${String(value ?? "").replaceAll('"', '""')}"`;

const downloadText = (filename: string, content: string, type: string) => {
  const blob = new Blob([content], { type });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(href);
};

const getContactName = (contacts: Contact[], contactId?: string, fallback = "") =>
  contacts.find((contact) => contact.id === contactId)?.name ?? fallback;

const validateLedger = (ledger: LedgerData) => {
  const issues: string[] = [];
  if (!ledger.profile.name.trim()) issues.push("Business name is missing.");
  if (!/^[A-Z]{3}$/.test(ledger.profile.currency)) {
    issues.push("Currency should be a 3-letter code.");
  }
  if (ledger.transactions.some((transaction) => transaction.amount <= 0)) {
    issues.push("One or more money records has a non-positive amount.");
  }
  if (ledger.inventory.some((item) => item.quantity < 0 || item.reorderLevel < 0)) {
    issues.push("Inventory quantities and low-stock levels must not be negative.");
  }
  if (ledger.assets.some((asset) => asset.value < 0 || asset.quantity <= 0)) {
    issues.push("Assets should have positive quantities and non-negative values.");
  }
  if (ledger.contacts.some((contact) => !contact.name.trim())) {
    issues.push("A contact is missing a name.");
  }
  return issues;
};

const statusTone: Record<AssetStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  needs_attention: "bg-amber-50 text-amber-700 ring-amber-200",
  resting: "bg-sky-50 text-sky-700 ring-sky-200",
  sold: "bg-stone-100 text-stone-600 ring-stone-200",
};

export default function LocalOperationsApp() {
  const [ledger, setLedger] = useState<LedgerData>(() => createInitialLedger());
  const [activeView, setActiveView] = useState<ViewKey>("dashboard");
  const [activeMode, setActiveMode] = useState<BusinessMode>("simple_local");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState("");

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const savedLedger = readStoredLedger();
      setLedger(savedLedger);
      setActiveMode(savedLedger.profile.mode);
      setHydrated(true);
    }, 0);

    return () => window.clearTimeout(handle);
  }, []);

  useEffect(() => {
    if (hydrated) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ledger));
      const handle = window.setTimeout(() => {
        setLastSavedAt(
          new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        );
      }, 0);
      return () => window.clearTimeout(handle);
    }
  }, [ledger, hydrated]);

  const template = getTemplate(ledger.profile.operationType);

  const totals = useMemo(() => {
    const monthKey = currentMonthKey();
    const monthlyTransactions = ledger.transactions.filter((transaction) =>
      transaction.date.startsWith(monthKey),
    );
    const income = ledger.transactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const expenses = ledger.transactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const owed = ledger.transactions
      .filter((transaction) => transaction.status !== "paid")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const lowStock = ledger.inventory.filter(
      (item) => item.quantity <= item.reorderLevel,
    );
    const dueReminders = ledger.reminders.filter(
      (reminder) => reminder.status === "open" && isDueSoon(reminder.dueDate),
    );
    const monthlyIncome = monthlyTransactions
      .filter((transaction) => transaction.type === "income")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const monthlyExpenses = monthlyTransactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const inventoryValue = ledger.inventory.reduce(
      (sum, item) => sum + item.quantity * (item.unitCost ?? 0),
      0,
    );
    const assetValue = ledger.assets.reduce((sum, asset) => sum + asset.value, 0);
    const cashBalance = income - expenses;
    const maintenanceDue = ledger.assets.filter(
      (asset) => asset.status !== "sold" && isOverdueOrDueSoon(asset.nextServiceDate),
    );
    const budgetAlerts = ledger.budgets
      .map((budget) => {
        const actual = monthlyTransactions
          .filter(
            (transaction) =>
              transaction.type === budget.type && transaction.category === budget.category,
          )
          .reduce((sum, transaction) => sum + transaction.amount, 0);
        return {
          ...budget,
          actual,
          remaining:
            budget.type === "expense"
              ? budget.monthlyLimit - actual
              : actual - budget.monthlyLimit,
        };
      })
      .filter((budget) =>
        budget.type === "expense"
          ? budget.actual >= budget.monthlyLimit * 0.8
          : budget.actual < budget.monthlyLimit,
      );
    const dataIssues = validateLedger(ledger);
    const reserveGap = Math.max(0, ledger.settings.lowCashReserve - cashBalance);
    const healthScore = Math.max(
      0,
      100 -
        lowStock.length * 10 -
        dueReminders.length * 8 -
        maintenanceDue.length * 8 -
        budgetAlerts.filter((budget) => budget.type === "expense" && budget.remaining < 0)
          .length *
          12 -
        dataIssues.length * 10 -
        (reserveGap > 0 ? 12 : 0),
    );

    return {
      income,
      expenses,
      profit: income - expenses,
      owed,
      cashBalance,
      monthlyIncome,
      monthlyExpenses,
      monthlyProfit: monthlyIncome - monthlyExpenses,
      inventoryValue,
      assetValue,
      reserveGap,
      healthScore,
      lowStock,
      dueReminders,
      maintenanceDue,
      budgetAlerts,
      dataIssues,
    };
  }, [ledger]);

  const updateProfile = (updates: Partial<LedgerData["profile"]>) => {
    setLedger((current) => ({
      ...current,
      profile: { ...current.profile, ...updates },
    }));
  };

  const changeOperation = (operationType: OperationType) => {
    const fresh = createInitialLedger(operationType);
    setLedger((current) => ({
      ...fresh,
      profile: {
        ...fresh.profile,
        ownerName: current.profile.ownerName,
        location: current.profile.location,
        currency: current.profile.currency,
      },
    }));
    setActiveMode("simple_local");
    setActiveView("dashboard");
  };

  const changeMode = (mode: BusinessMode) => {
    setActiveMode(mode);
    setLedger((current) => ({
      ...current,
      profile: { ...current.profile, mode },
    }));
  };

  const resetDemo = () => {
    const fresh = createInitialLedger(ledger.profile.operationType);
    setLedger(
      withAudit(
        fresh,
        "reset",
        "ledger",
        "local",
        `Reset sample data for ${getTemplate(ledger.profile.operationType).label}.`,
      ),
    );
    setActiveMode("simple_local");
    setActiveView("dashboard");
  };

  const exportBackup = () => {
    downloadText(
      `localops-backup-${todayIso()}.json`,
      JSON.stringify(ledger, null, 2),
      "application/json",
    );
    setLedger((current) =>
      withAudit(current, "exported", "ledger", "local", "Downloaded JSON backup."),
    );
  };

  const exportTransactionsCsv = () => {
    const header = [
      "date",
      "type",
      "category",
      "description",
      "amount",
      "party",
      "status",
      "notes",
    ];
    const rows = ledger.transactions.map((transaction) =>
      [
        transaction.date,
        transaction.type,
        transaction.category,
        transaction.description,
        transaction.amount,
        getContactName(ledger.contacts, transaction.contactId, transaction.party),
        transaction.status,
        transaction.notes,
      ]
        .map(csvCell)
        .join(","),
    );
    downloadText(
      `localops-transactions-${todayIso()}.csv`,
      [header.join(","), ...rows].join("\n"),
      "text/csv",
    );
    setLedger((current) =>
      withAudit(current, "exported", "transactions", "csv", "Downloaded transaction CSV."),
    );
  };

  const importBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = normalizeLedger(JSON.parse(String(reader.result ?? "")));
        setLedger(
          withAudit(
            imported,
            "imported",
            "ledger",
            "local",
            `Imported backup from ${file.name}.`,
          ),
        );
        setActiveMode("simple_local");
        setActiveView("dashboard");
      } catch {
        setLedger((current) =>
          withAudit(
            current,
            "import_failed",
            "ledger",
            "local",
            `Could not import ${file.name}.`,
          ),
        );
      }
    };
    reader.readAsText(file);
  };

  const currentView = () => {
    if (activeMode !== "simple_local") {
      return (
        <FutureMode
          mode={activeMode}
          onBack={() => changeMode("simple_local")}
          currency={ledger.profile.currency}
        />
      );
    }

    switch (activeView) {
      case "dashboard":
        return (
          <DashboardView
            ledger={ledger}
            totals={totals}
            template={template}
            updateProfile={updateProfile}
            changeOperation={changeOperation}
            resetDemo={resetDemo}
            setActiveView={setActiveView}
          />
        );
      case "daily":
        return <DailyLogView ledger={ledger} setLedger={setLedger} template={template} />;
      case "money":
        return <MoneyView ledger={ledger} setLedger={setLedger} template={template} />;
      case "inventory":
        return <InventoryView ledger={ledger} setLedger={setLedger} />;
      case "assets":
        return <AssetsView ledger={ledger} setLedger={setLedger} />;
      case "people":
        return <PeopleView ledger={ledger} setLedger={setLedger} />;
      case "reminders":
        return <RemindersView ledger={ledger} setLedger={setLedger} />;
      case "reports":
        return (
          <ReportsView
            ledger={ledger}
            totals={totals}
            onExportCsv={exportTransactionsCsv}
          />
        );
      case "planning":
        return (
          <PlanningView
            ledger={ledger}
            setLedger={setLedger}
            template={template}
            totals={totals}
            onExportBackup={exportBackup}
            onImportBackup={importBackup}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-stone-950">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-[#f7f4ee]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            className="grid size-10 place-items-center rounded-md border border-stone-300 bg-white text-stone-800 shadow-sm lg:hidden"
            onClick={() => setMobileNavOpen((open) => !open)}
            title="Menu"
          >
            {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-md bg-stone-950 text-white">
              <Home size={19} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-stone-700">
                LocalOps Ledger
              </p>
              <h1 className="truncate text-base font-bold tracking-normal sm:text-xl">
                {ledger.profile.name}
              </h1>
            </div>
          </div>
          <div className="hidden text-right sm:block">
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Local autosave
            </p>
            <p className="text-xs font-semibold text-stone-700">
              {lastSavedAt ? `Saved ${lastSavedAt}` : "Loading saved data"}
            </p>
          </div>
          <ModeSwitch activeMode={activeMode} onChange={changeMode} />
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[250px_1fr]">
        <aside
          className={`${
            mobileNavOpen ? "block" : "hidden"
          } rounded-lg border border-stone-200 bg-white p-2 shadow-sm lg:block lg:self-start lg:sticky lg:top-20`}
        >
          <div className="mb-2 grid grid-cols-2 gap-2 rounded-md bg-stone-100 p-1">
            {operationTemplates.map((item) => {
              const Icon = operationIcons[item.id];
              const selected = item.id === ledger.profile.operationType;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => changeOperation(item.id)}
                  className={`flex min-h-10 items-center justify-center gap-2 rounded-md px-2 text-xs font-semibold transition ${
                    selected
                      ? "bg-white text-stone-950 shadow-sm"
                      : "text-stone-600 hover:bg-white/70"
                  }`}
                  title={item.label}
                >
                  <Icon size={15} />
                  <span className="truncate">{item.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const selected = item.key === activeView && activeMode === "simple_local";
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveView(item.key);
                    changeMode("simple_local");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-semibold transition ${
                    selected
                      ? "bg-stone-950 text-white"
                      : "text-stone-700 hover:bg-stone-100"
                  }`}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-3 rounded-md border border-stone-200 bg-[#f8faf7] p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Operation
            </p>
            <p className="mt-1 text-sm font-bold text-stone-950">{template.label}</p>
            <p className="mt-1 text-xs leading-5 text-stone-600">{template.description}</p>
          </div>
        </aside>

        <main className="min-w-0">{currentView()}</main>
      </div>
    </div>
  );
}

function ModeSwitch({
  activeMode,
  onChange,
}: {
  activeMode: BusinessMode;
  onChange: (mode: BusinessMode) => void;
}) {
  const modes: Array<{ key: BusinessMode; icon: typeof Home }> = [
    { key: "simple_local", icon: Home },
    { key: "growing_local", icon: TrendingUp },
    { key: "small_enterprise", icon: Users },
  ];

  return (
    <div className="hidden rounded-md border border-stone-300 bg-white p-1 shadow-sm md:flex">
      {modes.map((mode) => {
        const Icon = mode.icon;
        const active = mode.key === activeMode;
        return (
          <button
            key={mode.key}
            type="button"
            onClick={() => onChange(mode.key)}
            className={`flex h-9 items-center gap-2 rounded px-3 text-xs font-bold transition ${
              active ? "bg-stone-950 text-white" : "text-stone-600 hover:bg-stone-100"
            }`}
          >
            <Icon size={15} />
            <span>{modeLabels[mode.key]}</span>
          </button>
        );
      })}
    </div>
  );
}

function DashboardView({
  ledger,
  totals,
  template,
  updateProfile,
  changeOperation,
  resetDemo,
  setActiveView,
}: {
  ledger: LedgerData;
  totals: LedgerTotals;
  template: ReturnType<typeof getTemplate>;
  updateProfile: (updates: Partial<LedgerData["profile"]>) => void;
  changeOperation: (operationType: OperationType) => void;
  resetDemo: () => void;
  setActiveView: (view: ViewKey) => void;
}) {
  const currency = ledger.profile.currency;
  const recentTransactions = sortByDateDesc(ledger.transactions).slice(0, 5);
  const recentLogs = sortByDateDesc(ledger.logs).slice(0, 4);

  return (
    <div className="space-y-5">
      <section className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="grid gap-0 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                Phase 1
              </span>
              <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-700 ring-1 ring-stone-200">
                {template.label}
              </span>
            </div>
            <h2 className="mt-4 max-w-2xl text-3xl font-black tracking-normal text-stone-950 sm:text-4xl">
              Daily records for real small operations.
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-stone-600">
              Track money in, money out, stock, assets, reminders, and the work
              that happened today.
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setActiveView("money")}
                className="flex items-center justify-between rounded-md bg-stone-950 px-4 py-3 text-left text-sm font-bold text-white shadow-sm"
              >
                <span>Add money record</span>
                <Plus size={17} />
              </button>
              <button
                type="button"
                onClick={() => setActiveView("daily")}
                className="flex items-center justify-between rounded-md border border-stone-300 bg-white px-4 py-3 text-left text-sm font-bold text-stone-900 shadow-sm"
              >
                <span>Write daily note</span>
                <PenLine size={17} />
              </button>
              <button
                type="button"
                onClick={() => setActiveView("inventory")}
                className="flex items-center justify-between rounded-md border border-stone-300 bg-white px-4 py-3 text-left text-sm font-bold text-stone-900 shadow-sm"
              >
                <span>Update stock</span>
                <Package size={17} />
              </button>
            </div>
          </div>

          <div className="border-t border-stone-200 bg-[#edf6f0] p-5 lg:border-l lg:border-t-0">
            <div className="grid gap-3">
              <label className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
                  Business name
                </span>
                <input
                  value={ledger.profile.name}
                  onChange={(event) => updateProfile({ name: event.target.value })}
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-semibold outline-none ring-emerald-500/20 focus:ring-4"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
                    Location
                  </span>
                  <input
                    value={ledger.profile.location}
                    onChange={(event) => updateProfile({ location: event.target.value })}
                    className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none ring-emerald-500/20 focus:ring-4"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
                    Currency
                  </span>
                  <input
                    value={ledger.profile.currency}
                    onChange={(event) =>
                      updateProfile({ currency: event.target.value.toUpperCase() })
                    }
                    maxLength={3}
                    className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-semibold outline-none ring-emerald-500/20 focus:ring-4"
                  />
                </label>
              </div>
              <label className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
                  Operation type
                </span>
                <select
                  value={ledger.profile.operationType}
                  onChange={(event) => changeOperation(event.target.value as OperationType)}
                  className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-semibold outline-none ring-emerald-500/20 focus:ring-4"
                >
                  {operationTemplates.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={resetDemo}
                className="flex items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-700"
              >
                <Settings size={16} />
                Reset sample data
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Income"
          value={formatMoney(totals.income, currency)}
          icon={ArrowUpCircle}
          tone="green"
        />
        <MetricCard
          label="Expenses"
          value={formatMoney(totals.expenses, currency)}
          icon={ArrowDownCircle}
          tone="red"
        />
        <MetricCard
          label="Profit"
          value={formatMoney(totals.profit, currency)}
          icon={Coins}
          tone={totals.profit >= 0 ? "blue" : "red"}
        />
        <MetricCard
          label="Needs attention"
          value={`${
            totals.lowStock.length +
            totals.dueReminders.length +
            totals.maintenanceDue.length +
            totals.budgetAlerts.length +
            totals.dataIssues.length
          }`}
          icon={AlertTriangle}
          tone="amber"
        />
        <MetricCard
          label="Health score"
          value={`${totals.healthScore}/100`}
          icon={ShieldCheck}
          tone={totals.healthScore >= 75 ? "green" : totals.healthScore >= 50 ? "amber" : "red"}
        />
        <MetricCard
          label="This month"
          value={formatMoney(totals.monthlyProfit, currency)}
          icon={BarChart3}
          tone={totals.monthlyProfit >= 0 ? "green" : "red"}
        />
        <MetricCard
          label="Reserve gap"
          value={formatMoney(totals.reserveGap, currency)}
          icon={Target}
          tone={totals.reserveGap === 0 ? "green" : "amber"}
        />
        <MetricCard
          label="Stock value"
          value={formatMoney(totals.inventoryValue, currency)}
          icon={Package}
          tone="blue"
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Panel title="Today and soon" icon={Bell}>
          <div className="grid gap-3 sm:grid-cols-2">
            {totals.dueReminders.length === 0 &&
            totals.lowStock.length === 0 &&
            totals.maintenanceDue.length === 0 &&
            totals.budgetAlerts.length === 0 &&
            totals.dataIssues.length === 0 ? (
              <EmptyLine text="No urgent reminders." />
            ) : (
              totals.dueReminders.map((reminder) => (
                <div
                  key={reminder.id}
                  className="rounded-md border border-amber-200 bg-amber-50 p-3"
                >
                  <p className="text-sm font-bold text-amber-950">{reminder.title}</p>
                  <p className="mt-1 text-xs font-semibold text-amber-700">
                    {reminder.dueDate} - {reminder.relatedTo}
                  </p>
                </div>
              ))
            )}
            {totals.lowStock.map((item) => (
              <div key={item.id} className="rounded-md border border-rose-200 bg-rose-50 p-3">
                <p className="text-sm font-bold text-rose-950">{item.name}</p>
                <p className="mt-1 text-xs font-semibold text-rose-700">
                  {item.quantity} {item.unit} left
                </p>
              </div>
            ))}
            {totals.maintenanceDue.map((asset) => (
              <div key={asset.id} className="rounded-md border border-sky-200 bg-sky-50 p-3">
                <p className="text-sm font-bold text-sky-950">{asset.name}</p>
                <p className="mt-1 text-xs font-semibold text-sky-700">
                  Service due {asset.nextServiceDate}
                </p>
              </div>
            ))}
            {totals.budgetAlerts.slice(0, 2).map((budget) => (
              <div
                key={budget.id}
                className="rounded-md border border-orange-200 bg-orange-50 p-3"
              >
                <p className="text-sm font-bold text-orange-950">{budget.category}</p>
                <p className="mt-1 text-xs font-semibold text-orange-700">
                  {budget.type === "expense" ? "Budget watch" : "Income target"} -{" "}
                  {formatMoney(budget.actual, currency)}
                </p>
              </div>
            ))}
            {totals.dataIssues.slice(0, 2).map((issue) => (
              <div key={issue} className="rounded-md border border-stone-300 bg-white p-3">
                <p className="text-sm font-bold text-stone-950">Data check</p>
                <p className="mt-1 text-xs font-semibold text-stone-600">{issue}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Recent money records" icon={ReceiptText}>
          <div className="space-y-2">
            {recentTransactions.map((transaction) => (
              <RecordRow
                key={transaction.id}
                title={transaction.description}
                subtitle={`${transaction.date} - ${transaction.category}`}
                amount={formatMoney(transaction.amount, currency)}
                positive={transaction.type === "income"}
              />
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Recent daily notes" icon={ClipboardList}>
          <div className="space-y-2">
            {recentLogs.map((log) => (
              <div key={log.id} className="rounded-md border border-stone-200 bg-white p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-stone-950">{log.title}</p>
                    <p className="mt-1 text-xs font-semibold text-stone-500">
                      {log.date} - {log.category}
                    </p>
                  </div>
                  <Activity size={16} className="shrink-0 text-stone-400" />
                </div>
                {log.notes ? (
                  <p className="mt-2 text-sm leading-6 text-stone-600">{log.notes}</p>
                ) : null}
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Stock snapshot" icon={Package}>
          <div className="grid gap-3 sm:grid-cols-2">
            {ledger.inventory.map((item) => (
              <StockCard key={item.id} item={item} />
            ))}
          </div>
        </Panel>
      </section>
    </div>
  );
}

function DailyLogView({
  ledger,
  setLedger,
  template,
}: {
  ledger: LedgerData;
  setLedger: React.Dispatch<React.SetStateAction<LedgerData>>;
  template: ReturnType<typeof getTemplate>;
}) {
  const [draft, setDraft] = useState<DraftLog>({
    title: template.logCategories[0] ?? "Work done",
    category: template.logCategories[0] ?? "Work done",
    linkedAssetId: "",
    date: todayIso(),
    notes: "",
  });

  const addLog = () => {
    if (!draft.title.trim() && !draft.notes.trim()) return;
    const logId = uid("log");
    setLedger((current) => ({
      ...withAudit(
        current,
        "created",
        "daily_log",
        logId,
        `Added daily log ${draft.title.trim() || draft.category}.`,
      ),
      logs: [
        {
          id: logId,
          date: draft.date,
          title: draft.title.trim() || draft.category,
          category: draft.category,
          linkedAssetId: draft.linkedAssetId,
          notes: draft.notes.trim(),
        },
        ...current.logs,
      ],
    }));
    setDraft({
      title: template.logCategories[0] ?? "Work done",
      category: template.logCategories[0] ?? "Work done",
      linkedAssetId: "",
      date: todayIso(),
      notes: "",
    });
  };

  return (
    <Workspace title="Daily Log" icon={ClipboardList}>
      <FormPanel title="Add today's record" actionLabel="Save record" actionIcon={Plus} onSubmit={addLog}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Date">
            <input
              type="date"
              value={draft.date}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Category">
            <select
              value={draft.category}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  category: event.target.value,
                  title: event.target.value,
                })
              }
              className={inputClass}
            >
              {template.logCategories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </Field>
          <Field label="Title">
            <input
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Related asset">
            <select
              value={draft.linkedAssetId}
              onChange={(event) =>
                setDraft({ ...draft, linkedAssetId: event.target.value })
              }
              className={inputClass}
            >
              <option value="">None</option>
              {ledger.assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <textarea
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            className={`${inputClass} min-h-28 resize-y`}
          />
        </Field>
      </FormPanel>

      <Panel title="Logbook" icon={FileText}>
        <div className="grid gap-3">
          {sortByDateDesc(ledger.logs).map((log) => {
            const asset = ledger.assets.find((item) => item.id === log.linkedAssetId);
            return (
              <div key={log.id} className="rounded-md border border-stone-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-black text-stone-950">{log.title}</p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-wide text-stone-500">
                      {log.date} - {log.category}
                    </p>
                  </div>
                  {asset ? (
                    <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-700">
                      {asset.name}
                    </span>
                  ) : null}
                </div>
                {log.notes ? (
                  <p className="mt-3 text-sm leading-6 text-stone-600">{log.notes}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      </Panel>
    </Workspace>
  );
}

function MoneyView({
  ledger,
  setLedger,
  template,
}: {
  ledger: LedgerData;
  setLedger: React.Dispatch<React.SetStateAction<LedgerData>>;
  template: ReturnType<typeof getTemplate>;
}) {
  const [draft, setDraft] = useState<DraftTransaction>({
    type: "expense",
    amount: "",
    category: template.transactionCategories.expense[0],
    description: "",
    party: "",
    contactId: "",
    date: todayIso(),
    status: "paid",
    notes: "",
  });
  const [filters, setFilters] = useState<MoneyFilters>({
    query: "",
    type: "all",
    status: "all",
    startDate: "",
    endDate: "",
  });

  const categories = template.transactionCategories[draft.type];
  const currency = ledger.profile.currency;
  const filteredTransactions = sortByDateDesc(ledger.transactions).filter((transaction) => {
    const party = getContactName(ledger.contacts, transaction.contactId, transaction.party);
    const haystack = [
      transaction.description,
      transaction.category,
      transaction.notes,
      party,
    ]
      .join(" ")
      .toLowerCase();
    const matchesQuery = haystack.includes(filters.query.trim().toLowerCase());
    const matchesType = filters.type === "all" || transaction.type === filters.type;
    const matchesStatus = filters.status === "all" || transaction.status === filters.status;
    const matchesStart = !filters.startDate || transaction.date >= filters.startDate;
    const matchesEnd = !filters.endDate || transaction.date <= filters.endDate;
    return matchesQuery && matchesType && matchesStatus && matchesStart && matchesEnd;
  });

  const addTransaction = () => {
    const amount = toNumber(draft.amount);
    if (!amount || !draft.description.trim()) return;
    const transactionId = uid("txn");
    const contactName = getContactName(ledger.contacts, draft.contactId);

    setLedger((current) => ({
      ...withAudit(
        current,
        "created",
        "transaction",
        transactionId,
        `Recorded ${draft.type} ${draft.description.trim()}.`,
      ),
      transactions: [
        {
          id: transactionId,
          date: draft.date,
          type: draft.type,
          category: draft.category,
          description: draft.description.trim(),
          amount,
          party: draft.party.trim() || contactName,
          contactId: draft.contactId,
          status: draft.status,
          notes: draft.notes.trim(),
        },
        ...current.transactions,
      ],
    }));
    setDraft({
      type: draft.type,
      amount: "",
      category: template.transactionCategories[draft.type][0],
      description: "",
      party: "",
      contactId: "",
      date: todayIso(),
      status: "paid",
      notes: "",
    });
  };

  const removeTransaction = (id: string) => {
    setLedger((current) => ({
      ...withAudit(current, "deleted", "transaction", id, "Removed a money record."),
      transactions: current.transactions.filter((transaction) => transaction.id !== id),
    }));
  };

  const setPaymentStatus = (id: string, status: PaymentStatus) => {
    setLedger((current) => ({
      ...withAudit(
        current,
        "status_changed",
        "transaction",
        id,
        `Changed payment status to ${status}.`,
      ),
      transactions: current.transactions.map((transaction) =>
        transaction.id === id ? { ...transaction, status } : transaction,
      ),
    }));
  };

  return (
    <Workspace title="Money" icon={ReceiptText}>
      <FormPanel title="Add money record" actionLabel="Save money record" actionIcon={Plus} onSubmit={addTransaction}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Type">
            <div className="grid grid-cols-2 gap-2">
              {(["expense", "income"] as TransactionType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      type,
                      category: template.transactionCategories[type][0],
                    })
                  }
                  className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-bold capitalize ${
                    draft.type === type
                      ? "border-stone-950 bg-stone-950 text-white"
                      : "border-stone-300 bg-white text-stone-700"
                  }`}
                >
                  {type === "income" ? <ArrowUpCircle size={16} /> : <ArrowDownCircle size={16} />}
                  {type}
                </button>
              ))}
            </div>
          </Field>
          <Field label={`Amount (${currency})`}>
            <input
              inputMode="decimal"
              value={draft.amount}
              onChange={(event) => setDraft({ ...draft, amount: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Category">
            <select
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
              className={inputClass}
            >
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input
              type="date"
              value={draft.date}
              onChange={(event) => setDraft({ ...draft, date: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Description">
            <input
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Person or business">
            <input
              value={draft.party}
              onChange={(event) => setDraft({ ...draft, party: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Saved contact">
            <select
              value={draft.contactId}
              onChange={(event) => setDraft({ ...draft, contactId: event.target.value })}
              className={inputClass}
            >
              <option value="">No linked contact</option>
              {ledger.contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name} ({contact.role})
                </option>
              ))}
            </select>
          </Field>
          <Field label="Payment status">
            <select
              value={draft.status}
              onChange={(event) =>
                setDraft({ ...draft, status: event.target.value as PaymentStatus })
              }
              className={inputClass}
            >
              <option value="paid">Paid</option>
              <option value="owed">Owed</option>
              <option value="partial">Partial</option>
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <textarea
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            className={`${inputClass} min-h-24 resize-y`}
          />
        </Field>
      </FormPanel>

      <Panel title="Find and review records" icon={Filter}>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto_auto]">
          <Field label="Search">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                value={filters.query}
                onChange={(event) => setFilters({ ...filters, query: event.target.value })}
                className={`${inputClass} pl-9`}
              />
            </div>
          </Field>
          <Field label="Type">
            <select
              value={filters.type}
              onChange={(event) =>
                setFilters({ ...filters, type: event.target.value as MoneyFilters["type"] })
              }
              className={inputClass}
            >
              <option value="all">All</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          </Field>
          <Field label="Status">
            <select
              value={filters.status}
              onChange={(event) =>
                setFilters({
                  ...filters,
                  status: event.target.value as MoneyFilters["status"],
                })
              }
              className={inputClass}
            >
              <option value="all">All</option>
              <option value="paid">Paid</option>
              <option value="owed">Owed</option>
              <option value="partial">Partial</option>
            </select>
          </Field>
          <Field label="From">
            <input
              type="date"
              value={filters.startDate}
              onChange={(event) => setFilters({ ...filters, startDate: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="To">
            <input
              type="date"
              value={filters.endDate}
              onChange={(event) => setFilters({ ...filters, endDate: event.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
        <p className="mt-3 text-sm font-semibold text-stone-600">
          Showing {filteredTransactions.length} of {ledger.transactions.length} records.
        </p>
      </Panel>

      <Panel title="Ledger" icon={Banknote}>
        <div className="space-y-2">
          {filteredTransactions.map((transaction) => (
            <div
              key={transaction.id}
              className="grid gap-3 rounded-md border border-stone-200 bg-white p-3 sm:grid-cols-[1fr_auto_auto_auto]"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-black text-stone-950">
                    {transaction.description}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      transaction.type === "income"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {transaction.type}
                  </span>
                </div>
                <p className="mt-1 text-xs font-semibold text-stone-500">
                  {transaction.date} - {transaction.category}
                  {getContactName(ledger.contacts, transaction.contactId, transaction.party)
                    ? ` - ${getContactName(
                        ledger.contacts,
                        transaction.contactId,
                        transaction.party,
                      )}`
                    : ""}
                </p>
                {transaction.notes ? (
                  <p className="mt-2 text-sm leading-6 text-stone-600">{transaction.notes}</p>
                ) : null}
              </div>
              <p
                className={`self-center text-base font-black ${
                  transaction.type === "income" ? "text-emerald-700" : "text-rose-700"
                }`}
              >
                {transaction.type === "income" ? "+" : "-"}
                {formatMoney(transaction.amount, currency)}
              </p>
              <select
                value={transaction.status}
                onChange={(event) =>
                  setPaymentStatus(transaction.id, event.target.value as PaymentStatus)
                }
                className="h-9 self-center rounded-md border border-stone-300 bg-white px-2 text-xs font-bold capitalize text-stone-700"
                title="Payment status"
              >
                <option value="paid">Paid</option>
                <option value="owed">Owed</option>
                <option value="partial">Partial</option>
              </select>
              <button
                type="button"
                onClick={() => removeTransaction(transaction.id)}
                className="grid size-9 place-items-center self-center rounded-md border border-stone-300 text-stone-500 hover:bg-stone-100"
                title="Remove"
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      </Panel>
    </Workspace>
  );
}

function InventoryView({
  ledger,
  setLedger,
}: {
  ledger: LedgerData;
  setLedger: React.Dispatch<React.SetStateAction<LedgerData>>;
}) {
  const [draft, setDraft] = useState<DraftInventory>({
    name: "",
    category: "",
    unit: "",
    quantity: "",
    reorderLevel: "",
    unitCost: "",
    supplierId: "",
    notes: "",
  });
  const [adjustDraft, setAdjustDraft] = useState({
    itemId: ledger.inventory[0]?.id ?? "",
    quantity: "1",
    direction: "out" as "in" | "out",
    reason: "Stock used",
    notes: "",
  });

  const addInventory = () => {
    if (!draft.name.trim()) return;
    const itemId = uid("inv");
    setLedger((current) => ({
      ...withAudit(current, "created", "inventory_item", itemId, `Added ${draft.name.trim()}.`),
      inventory: [
        {
          id: itemId,
          name: draft.name.trim(),
          category: draft.category.trim() || "Stock",
          unit: draft.unit.trim() || "units",
          quantity: toNumber(draft.quantity),
          reorderLevel: toNumber(draft.reorderLevel),
          unitCost: toNumber(draft.unitCost),
          supplierId: draft.supplierId,
          notes: draft.notes.trim(),
        },
        ...current.inventory,
      ],
    }));
    setDraft({
      name: "",
      category: "",
      unit: "",
      quantity: "",
      reorderLevel: "",
      unitCost: "",
      supplierId: "",
      notes: "",
    });
  };

  const adjustStock = (
    item: InventoryItem,
    change: number,
    reason = change > 0 ? "Stock added" : "Stock used",
    notes = "",
  ) => {
    const movementId = uid("move");
    setLedger((current) => ({
      ...withAudit(
        current,
        "updated",
        "inventory_item",
        item.id,
        `${change > 0 ? "Added" : "Used"} ${Math.abs(change)} ${item.unit} of ${item.name}.`,
      ),
      inventory: current.inventory.map((currentItem) =>
        currentItem.id === item.id
          ? {
              ...currentItem,
              quantity: Math.max(0, currentItem.quantity + change),
            }
          : currentItem,
      ),
      movements: [
        {
          id: movementId,
          itemId: item.id,
          date: todayIso(),
          change,
          reason,
          notes,
        },
        ...current.movements,
      ],
    }));
  };

  const submitAdjustment = () => {
    const item = ledger.inventory.find((row) => row.id === adjustDraft.itemId);
    const quantity = Math.abs(toNumber(adjustDraft.quantity));
    if (!item || !quantity) return;
    const change = adjustDraft.direction === "in" ? quantity : -quantity;
    adjustStock(item, change, adjustDraft.reason.trim() || "Manual adjustment", adjustDraft.notes);
    setAdjustDraft({ ...adjustDraft, quantity: "1", notes: "" });
  };

  return (
    <Workspace title="Inventory" icon={Package}>
      <FormPanel title="Add stock item" actionLabel="Save item" actionIcon={Plus} onSubmit={addInventory}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Category">
            <input
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Unit">
            <input
              value={draft.unit}
              onChange={(event) => setDraft({ ...draft, unit: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Current quantity">
            <input
              inputMode="decimal"
              value={draft.quantity}
              onChange={(event) => setDraft({ ...draft, quantity: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Low stock level">
            <input
              inputMode="decimal"
              value={draft.reorderLevel}
              onChange={(event) =>
                setDraft({ ...draft, reorderLevel: event.target.value })
              }
              className={inputClass}
            />
          </Field>
          <Field label={`Unit cost (${ledger.profile.currency})`}>
            <input
              inputMode="decimal"
              value={draft.unitCost}
              onChange={(event) => setDraft({ ...draft, unitCost: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Supplier">
            <select
              value={draft.supplierId}
              onChange={(event) => setDraft({ ...draft, supplierId: event.target.value })}
              className={inputClass}
            >
              <option value="">No supplier</option>
              {ledger.contacts
                .filter((contact) => contact.role === "supplier" || contact.role === "other")
                .map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <textarea
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            className={`${inputClass} min-h-20 resize-y`}
          />
        </Field>
      </FormPanel>

      <FormPanel
        title="Record stock movement"
        actionLabel="Apply movement"
        actionIcon={ClipboardCheck}
        onSubmit={submitAdjustment}
      >
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          <Field label="Item">
            <select
              value={adjustDraft.itemId}
              onChange={(event) =>
                setAdjustDraft({ ...adjustDraft, itemId: event.target.value })
              }
              className={inputClass}
            >
              {ledger.inventory.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Direction">
            <select
              value={adjustDraft.direction}
              onChange={(event) =>
                setAdjustDraft({
                  ...adjustDraft,
                  direction: event.target.value as "in" | "out",
                  reason: event.target.value === "in" ? "Stock added" : "Stock used",
                })
              }
              className={inputClass}
            >
              <option value="out">Used or sold</option>
              <option value="in">Added or returned</option>
            </select>
          </Field>
          <Field label="Quantity">
            <input
              inputMode="decimal"
              value={adjustDraft.quantity}
              onChange={(event) =>
                setAdjustDraft({ ...adjustDraft, quantity: event.target.value })
              }
              className={inputClass}
            />
          </Field>
          <Field label="Reason">
            <input
              value={adjustDraft.reason}
              onChange={(event) =>
                setAdjustDraft({ ...adjustDraft, reason: event.target.value })
              }
              className={inputClass}
            />
          </Field>
          <Field label="Notes">
            <input
              value={adjustDraft.notes}
              onChange={(event) =>
                setAdjustDraft({ ...adjustDraft, notes: event.target.value })
              }
              className={inputClass}
            />
          </Field>
        </div>
      </FormPanel>

      <Panel title="Stock items" icon={Package}>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ledger.inventory.map((item) => (
            <div key={item.id} className="rounded-md border border-stone-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-black text-stone-950">{item.name}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-stone-500">
                    {item.category}
                  </p>
                </div>
                {item.quantity <= item.reorderLevel ? (
                  <AlertTriangle size={18} className="shrink-0 text-amber-600" />
                ) : (
                  <Check size={18} className="shrink-0 text-emerald-600" />
                )}
              </div>
              <p className="mt-4 text-3xl font-black tracking-normal text-stone-950">
                {item.quantity}
                <span className="ml-1 text-sm font-bold text-stone-500">{item.unit}</span>
              </p>
              <p className="mt-1 text-xs font-semibold text-stone-500">
                Low stock at {item.reorderLevel} {item.unit}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <MiniFact
                  label="Stock value"
                  value={formatMoney(item.quantity * (item.unitCost ?? 0), ledger.profile.currency)}
                />
                <MiniFact
                  label="Supplier"
                  value={getContactName(ledger.contacts, item.supplierId, "Not set")}
                />
              </div>
              {item.notes ? (
                <p className="mt-3 text-sm leading-6 text-stone-600">{item.notes}</p>
              ) : null}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => adjustStock(item, -1)}
                  className="flex items-center justify-center gap-2 rounded-md border border-stone-300 px-3 py-2 text-sm font-bold text-stone-700"
                >
                  <Minus size={15} />
                  Use 1
                </button>
                <button
                  type="button"
                  onClick={() => adjustStock(item, 1)}
                  className="flex items-center justify-center gap-2 rounded-md bg-stone-950 px-3 py-2 text-sm font-bold text-white"
                >
                  <Plus size={15} />
                  Add 1
                </button>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Movement history" icon={History}>
        <div className="space-y-2">
          {ledger.movements.length === 0 ? <EmptyLine text="No stock movements yet." /> : null}
          {ledger.movements.slice(0, 12).map((movement) => {
            const item = ledger.inventory.find((row) => row.id === movement.itemId);
            return (
              <div
                key={movement.id}
                className="grid gap-2 rounded-md border border-stone-200 bg-white p-3 sm:grid-cols-[1fr_auto]"
              >
                <div>
                  <p className="text-sm font-black text-stone-950">
                    {item?.name ?? "Removed item"} - {movement.reason}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-stone-500">
                    {movement.date}
                    {movement.notes ? ` - ${movement.notes}` : ""}
                  </p>
                </div>
                <p
                  className={`text-sm font-black ${
                    movement.change >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {movement.change >= 0 ? "+" : ""}
                  {movement.change}
                </p>
              </div>
            );
          })}
        </div>
      </Panel>
    </Workspace>
  );
}

function AssetsView({
  ledger,
  setLedger,
}: {
  ledger: LedgerData;
  setLedger: React.Dispatch<React.SetStateAction<LedgerData>>;
}) {
  const [draft, setDraft] = useState<DraftAsset>({
    name: "",
    type: "",
    status: "active",
    quantity: "1",
    value: "",
    acquiredDate: todayIso(),
    nextServiceDate: "",
    responsibleContactId: "",
    notes: "",
  });

  const addAsset = () => {
    if (!draft.name.trim()) return;
    const assetId = uid("asset");
    setLedger((current) => ({
      ...withAudit(current, "created", "asset", assetId, `Added ${draft.name.trim()}.`),
      assets: [
        {
          id: assetId,
          name: draft.name.trim(),
          type: draft.type.trim() || "Asset",
          status: draft.status,
          quantity: toNumber(draft.quantity) || 1,
          acquiredDate: draft.acquiredDate,
          value: toNumber(draft.value),
          nextServiceDate: draft.nextServiceDate,
          responsibleContactId: draft.responsibleContactId,
          notes: draft.notes.trim(),
        },
        ...current.assets,
      ],
    }));
    setDraft({
      name: "",
      type: "",
      status: "active",
      quantity: "1",
      value: "",
      acquiredDate: todayIso(),
      nextServiceDate: "",
      responsibleContactId: "",
      notes: "",
    });
  };

  const updateStatus = (asset: Asset, status: AssetStatus) => {
    setLedger((current) => ({
      ...withAudit(
        current,
        "status_changed",
        "asset",
        asset.id,
        `Changed ${asset.name} to ${status}.`,
      ),
      assets: current.assets.map((item) =>
        item.id === asset.id ? { ...item, status } : item,
      ),
    }));
  };

  return (
    <Workspace title="Assets" icon={Warehouse}>
      <FormPanel title="Add animal, machine, tool, or batch" actionLabel="Save asset" actionIcon={Plus} onSubmit={addAsset}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Type">
            <input
              value={draft.type}
              onChange={(event) => setDraft({ ...draft, type: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Status">
            <select
              value={draft.status}
              onChange={(event) =>
                setDraft({ ...draft, status: event.target.value as AssetStatus })
              }
              className={inputClass}
            >
              <option value="active">Active</option>
              <option value="needs_attention">Needs attention</option>
              <option value="resting">Resting</option>
              <option value="sold">Sold</option>
            </select>
          </Field>
          <Field label="Quantity">
            <input
              inputMode="decimal"
              value={draft.quantity}
              onChange={(event) => setDraft({ ...draft, quantity: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label={`Value (${ledger.profile.currency})`}>
            <input
              inputMode="decimal"
              value={draft.value}
              onChange={(event) => setDraft({ ...draft, value: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Acquired date">
            <input
              type="date"
              value={draft.acquiredDate}
              onChange={(event) =>
                setDraft({ ...draft, acquiredDate: event.target.value })
              }
              className={inputClass}
            />
          </Field>
          <Field label="Next service date">
            <input
              type="date"
              value={draft.nextServiceDate}
              onChange={(event) =>
                setDraft({ ...draft, nextServiceDate: event.target.value })
              }
              className={inputClass}
            />
          </Field>
          <Field label="Responsible person">
            <select
              value={draft.responsibleContactId}
              onChange={(event) =>
                setDraft({ ...draft, responsibleContactId: event.target.value })
              }
              className={inputClass}
            >
              <option value="">No owner assigned</option>
              {ledger.contacts.map((contact) => (
                <option key={contact.id} value={contact.id}>
                  {contact.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Notes">
          <textarea
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            className={`${inputClass} min-h-20 resize-y`}
          />
        </Field>
      </FormPanel>

      <Panel title="Asset register" icon={Warehouse}>
        <div className="grid gap-3 md:grid-cols-2">
          {ledger.assets.map((asset) => (
            <div key={asset.id} className="rounded-md border border-stone-200 bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-base font-black text-stone-950">{asset.name}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-stone-500">
                    {asset.type} - Qty {asset.quantity}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ring-1 ${
                    statusTone[asset.status]
                  }`}
                >
                  {asset.status.replace("_", " ")}
                </span>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <MiniFact label="Acquired" value={asset.acquiredDate} />
                <MiniFact
                  label="Value"
                  value={formatMoney(asset.value, ledger.profile.currency)}
                />
                <MiniFact label="Next service" value={asset.nextServiceDate || "Not set"} />
                <MiniFact
                  label="Responsible"
                  value={getContactName(
                    ledger.contacts,
                    asset.responsibleContactId,
                    "Not assigned",
                  )}
                />
              </div>
              {asset.notes ? (
                <p className="mt-3 text-sm leading-6 text-stone-600">{asset.notes}</p>
              ) : null}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(["active", "needs_attention", "resting", "sold"] as AssetStatus[]).map(
                  (status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => updateStatus(asset, status)}
                      className={`rounded-md border px-2 py-2 text-xs font-bold ${
                        asset.status === status
                          ? "border-stone-950 bg-stone-950 text-white"
                          : "border-stone-300 bg-white text-stone-600"
                      }`}
                    >
                      {status.replace("_", " ")}
                    </button>
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </Workspace>
  );
}

function RemindersView({
  ledger,
  setLedger,
}: {
  ledger: LedgerData;
  setLedger: React.Dispatch<React.SetStateAction<LedgerData>>;
}) {
  const [draft, setDraft] = useState<DraftReminder>({
    title: "",
    dueDate: todayIso(),
    repeat: "One time",
    relatedTo: "",
  });

  const addReminder = () => {
    if (!draft.title.trim()) return;
    const reminderId = uid("reminder");
    setLedger((current) => ({
      ...withAudit(current, "created", "reminder", reminderId, `Added ${draft.title.trim()}.`),
      reminders: [
        {
          id: reminderId,
          title: draft.title.trim(),
          dueDate: draft.dueDate,
          repeat: draft.repeat,
          relatedTo: draft.relatedTo.trim(),
          status: "open",
        },
        ...current.reminders,
      ],
    }));
    setDraft({ title: "", dueDate: todayIso(), repeat: "One time", relatedTo: "" });
  };

  const setStatus = (id: string, status: ReminderStatus) => {
    setLedger((current) => {
      const reminder = current.reminders.find((item) => item.id === id);
      const nextDue =
        status === "done" && reminder ? nextRepeatDate(reminder.dueDate, reminder.repeat) : "";
      const repeatedReminder =
        reminder && nextDue
          ? [
              {
                ...reminder,
                id: uid("reminder"),
                dueDate: nextDue,
                status: "open" as ReminderStatus,
              },
            ]
          : [];
      return {
        ...withAudit(
          current,
          "status_changed",
          "reminder",
          id,
          `Marked reminder ${status}.`,
        ),
        reminders: [
          ...repeatedReminder,
          ...current.reminders.map((item) => (item.id === id ? { ...item, status } : item)),
        ],
      };
    });
  };

  return (
    <Workspace title="Reminders" icon={Bell}>
      <FormPanel title="Add reminder" actionLabel="Save reminder" actionIcon={Plus} onSubmit={addReminder}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Title">
            <input
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Due date">
            <input
              type="date"
              value={draft.dueDate}
              onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Repeat">
            <select
              value={draft.repeat}
              onChange={(event) => setDraft({ ...draft, repeat: event.target.value })}
              className={inputClass}
            >
              <option>One time</option>
              <option>Daily</option>
              <option>Every 2 days</option>
              <option>Weekly</option>
              <option>Monthly</option>
            </select>
          </Field>
          <Field label="Related to">
            <input
              value={draft.relatedTo}
              onChange={(event) => setDraft({ ...draft, relatedTo: event.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
      </FormPanel>

      <Panel title="Reminder list" icon={CalendarDays}>
        <div className="grid gap-3 md:grid-cols-2">
          {[...ledger.reminders]
            .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
            .map((reminder) => (
              <div
                key={reminder.id}
                className={`rounded-md border p-4 ${
                  reminder.status === "done"
                    ? "border-stone-200 bg-stone-50"
                    : isDueSoon(reminder.dueDate)
                      ? "border-amber-200 bg-amber-50"
                      : "border-stone-200 bg-white"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-black text-stone-950">{reminder.title}</p>
                    <p className="mt-1 text-xs font-bold uppercase tracking-wide text-stone-500">
                      {reminder.dueDate} - {reminder.repeat}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setStatus(reminder.id, reminder.status === "done" ? "open" : "done")
                    }
                    className={`grid size-9 place-items-center rounded-md border ${
                      reminder.status === "done"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : "border-stone-300 bg-white text-stone-500"
                    }`}
                    title="Toggle done"
                  >
                    <Check size={17} />
                  </button>
                </div>
                {reminder.relatedTo ? (
                  <p className="mt-3 text-sm font-semibold text-stone-600">
                    {reminder.relatedTo}
                  </p>
                ) : null}
              </div>
            ))}
        </div>
      </Panel>
    </Workspace>
  );
}

function ReportsView({
  ledger,
  totals,
  onExportCsv,
}: {
  ledger: LedgerData;
  totals: LedgerTotals;
  onExportCsv: () => void;
}) {
  const currency = ledger.profile.currency;
  const categoryTotals = ledger.transactions.reduce<Record<string, number>>(
    (accumulator, transaction) => {
      const signedAmount =
        transaction.type === "income" ? transaction.amount : -transaction.amount;
      accumulator[transaction.category] =
        (accumulator[transaction.category] ?? 0) + signedAmount;
      return accumulator;
    },
    {},
  );
  const stockLines = ledger.inventory.filter(
    (item) => item.quantity <= item.reorderLevel,
  );
  const monthKey = currentMonthKey();
  const budgetProgress = ledger.budgets.map((budget) => {
    const actual = ledger.transactions
      .filter(
        (transaction) =>
          transaction.date.startsWith(monthKey) &&
          transaction.type === budget.type &&
          transaction.category === budget.category,
      )
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    return {
      ...budget,
      actual,
      percent:
        budget.monthlyLimit > 0 ? Math.min(100, Math.round((actual / budget.monthlyLimit) * 100)) : 0,
    };
  });

  return (
    <Workspace title="Reports" icon={Gauge}>
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Net result"
          value={formatMoney(totals.profit, currency)}
          icon={Coins}
          tone={totals.profit >= 0 ? "green" : "red"}
        />
        <MetricCard
          label="Owed or partial"
          value={formatMoney(totals.owed, currency)}
          icon={ListChecks}
          tone="amber"
        />
        <MetricCard
          label="Asset value"
          value={formatMoney(totals.assetValue, currency)}
          icon={Warehouse}
          tone="blue"
        />
        <MetricCard
          label="Low stock"
          value={`${stockLines.length}`}
          icon={AlertTriangle}
          tone="red"
        />
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Reporting pack
            </p>
            <h3 className="text-lg font-black text-stone-950">
              Monthly snapshot and export controls
            </h3>
          </div>
          <button
            type="button"
            onClick={onExportCsv}
            className="flex items-center gap-2 rounded-md bg-stone-950 px-4 py-2 text-sm font-bold text-white"
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <MiniFact label="Month income" value={formatMoney(totals.monthlyIncome, currency)} />
          <MiniFact
            label="Month expenses"
            value={formatMoney(totals.monthlyExpenses, currency)}
          />
          <MiniFact label="Month net" value={formatMoney(totals.monthlyProfit, currency)} />
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel title="Money by category" icon={Banknote}>
          <div className="space-y-2">
            {Object.entries(categoryTotals)
              .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
              .map(([category, value]) => (
                <div
                  key={category}
                  className="flex items-center justify-between gap-3 rounded-md border border-stone-200 bg-white p-3"
                >
                  <p className="text-sm font-bold text-stone-900">{category}</p>
                  <p
                    className={`text-sm font-black ${
                      value >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {formatMoney(value, currency)}
                  </p>
                </div>
              ))}
          </div>
        </Panel>

        <Panel title="Attention list" icon={AlertTriangle}>
          <div className="space-y-2">
            {stockLines.length === 0 && totals.dueReminders.length === 0 ? (
              <EmptyLine text="Nothing urgent." />
            ) : null}
            {stockLines.map((item) => (
              <div
                key={item.id}
                className="rounded-md border border-rose-200 bg-rose-50 p-3"
              >
                <p className="text-sm font-black text-rose-950">{item.name}</p>
                <p className="mt-1 text-xs font-semibold text-rose-700">
                  {item.quantity} {item.unit} left
                </p>
              </div>
            ))}
            {totals.dueReminders.map((reminder) => (
              <div
                key={reminder.id}
                className="rounded-md border border-amber-200 bg-amber-50 p-3"
              >
                <p className="text-sm font-black text-amber-950">{reminder.title}</p>
                <p className="mt-1 text-xs font-semibold text-amber-700">
                  Due {reminder.dueDate}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <Panel title="Budget progress" icon={Target}>
          <div className="space-y-3">
            {budgetProgress.length === 0 ? <EmptyLine text="No budgets yet." /> : null}
            {budgetProgress.map((budget) => (
              <div key={budget.id} className="rounded-md border border-stone-200 bg-white p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-black text-stone-950">{budget.category}</p>
                  <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
                    {budget.type}
                  </p>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full ${
                      budget.type === "expense" && budget.percent >= 100
                        ? "bg-rose-500"
                        : "bg-emerald-600"
                    }`}
                    style={{ width: `${budget.percent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs font-semibold text-stone-600">
                  {formatMoney(budget.actual, currency)} of{" "}
                  {formatMoney(budget.monthlyLimit, currency)}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Data quality and audit" icon={ShieldCheck}>
          <div className="space-y-3">
            {totals.dataIssues.length === 0 ? (
              <EmptyLine text="No data quality issues found." />
            ) : (
              totals.dataIssues.map((issue) => (
                <div key={issue} className="rounded-md border border-amber-200 bg-amber-50 p-3">
                  <p className="text-sm font-bold text-amber-950">{issue}</p>
                </div>
              ))
            )}
            <div className="space-y-2">
              {ledger.auditEvents.slice(0, 6).map((event) => (
                <div key={event.id} className="rounded-md border border-stone-200 bg-white p-3">
                  <p className="text-sm font-black text-stone-950">{event.summary}</p>
                  <p className="mt-1 text-xs font-semibold text-stone-500">
                    {new Date(event.at).toLocaleString()} - {event.action}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </section>
    </Workspace>
  );
}

function PeopleView({
  ledger,
  setLedger,
}: {
  ledger: LedgerData;
  setLedger: React.Dispatch<React.SetStateAction<LedgerData>>;
}) {
  const [draft, setDraft] = useState<DraftContact>({
    name: "",
    role: "supplier",
    phone: "",
    location: "",
    notes: "",
  });
  const [roleFilter, setRoleFilter] = useState<"all" | ContactRole>("all");
  const [query, setQuery] = useState("");

  const filteredContacts = ledger.contacts.filter((contact) => {
    const matchesRole = roleFilter === "all" || contact.role === roleFilter;
    const matchesQuery = [contact.name, contact.phone, contact.location, contact.notes]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
    return matchesRole && matchesQuery;
  });

  const addContact = () => {
    if (!draft.name.trim()) return;
    const contactId = uid("contact");
    setLedger((current) => ({
      ...withAudit(current, "created", "contact", contactId, `Added ${draft.name.trim()}.`),
      contacts: [
        {
          id: contactId,
          name: draft.name.trim(),
          role: draft.role,
          phone: draft.phone.trim(),
          location: draft.location.trim(),
          notes: draft.notes.trim(),
        },
        ...current.contacts,
      ],
    }));
    setDraft({ name: "", role: "supplier", phone: "", location: "", notes: "" });
  };

  const removeContact = (id: string) => {
    setLedger((current) => ({
      ...withAudit(current, "deleted", "contact", id, "Removed contact."),
      contacts: current.contacts.filter((contact) => contact.id !== id),
      inventory: current.inventory.map((item) =>
        item.supplierId === id ? { ...item, supplierId: "" } : item,
      ),
      assets: current.assets.map((asset) =>
        asset.responsibleContactId === id ? { ...asset, responsibleContactId: "" } : asset,
      ),
      transactions: current.transactions.map((transaction) =>
        transaction.contactId === id ? { ...transaction, contactId: "" } : transaction,
      ),
    }));
  };

  return (
    <Workspace title="People" icon={UserRound}>
      <FormPanel title="Add supplier, customer, or helper" actionLabel="Save contact" actionIcon={Plus} onSubmit={addContact}>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Role">
            <select
              value={draft.role}
              onChange={(event) =>
                setDraft({ ...draft, role: event.target.value as ContactRole })
              }
              className={inputClass}
            >
              <option value="customer">Customer</option>
              <option value="supplier">Supplier</option>
              <option value="helper">Helper</option>
              <option value="lender">Lender</option>
              <option value="other">Other</option>
            </select>
          </Field>
          <Field label="Phone">
            <input
              value={draft.phone}
              onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Location">
            <input
              value={draft.location}
              onChange={(event) => setDraft({ ...draft, location: event.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label="Notes">
          <textarea
            value={draft.notes}
            onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
            className={`${inputClass} min-h-20 resize-y`}
          />
        </Field>
      </FormPanel>

      <Panel title="Directory" icon={BookOpen}>
        <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto]">
          <Field label="Search">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className={`${inputClass} pl-9`}
              />
            </div>
          </Field>
          <Field label="Role">
            <select
              value={roleFilter}
              onChange={(event) =>
                setRoleFilter(event.target.value as "all" | ContactRole)
              }
              className={inputClass}
            >
              <option value="all">All roles</option>
              <option value="customer">Customers</option>
              <option value="supplier">Suppliers</option>
              <option value="helper">Helpers</option>
              <option value="lender">Lenders</option>
              <option value="other">Other</option>
            </select>
          </Field>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredContacts.map((contact) => (
            <div key={contact.id} className="rounded-md border border-stone-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-black text-stone-950">{contact.name}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-stone-500">
                    {contact.role}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeContact(contact.id)}
                  className="grid size-8 place-items-center rounded-md border border-stone-300 text-stone-500 hover:bg-stone-100"
                  title="Remove"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="mt-4 grid gap-2">
                <MiniFact label="Phone" value={contact.phone || "Not set"} />
                <MiniFact label="Location" value={contact.location || "Not set"} />
              </div>
              {contact.notes ? (
                <p className="mt-3 text-sm leading-6 text-stone-600">{contact.notes}</p>
              ) : null}
            </div>
          ))}
        </div>
      </Panel>
    </Workspace>
  );
}

function PlanningView({
  ledger,
  setLedger,
  template,
  totals,
  onExportBackup,
  onImportBackup,
}: {
  ledger: LedgerData;
  setLedger: React.Dispatch<React.SetStateAction<LedgerData>>;
  template: ReturnType<typeof getTemplate>;
  totals: LedgerTotals;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}) {
  const [budgetDraft, setBudgetDraft] = useState<DraftBudget>({
    type: "expense",
    category: template.transactionCategories.expense[0],
    monthlyLimit: "",
    notes: "",
  });
  const categories = template.transactionCategories[budgetDraft.type];

  const updateSettings = (updates: Partial<LedgerSettings>) => {
    setLedger((current) => ({
      ...current,
      settings: { ...current.settings, ...updates },
    }));
  };

  const addBudget = () => {
    const monthlyLimit = toNumber(budgetDraft.monthlyLimit);
    if (!budgetDraft.category || !monthlyLimit) return;
    const budgetId = uid("budget");
    setLedger((current) => ({
      ...withAudit(
        current,
        "created",
        "budget",
        budgetId,
        `Added ${budgetDraft.category} ${budgetDraft.type} budget.`,
      ),
      budgets: [
        {
          id: budgetId,
          type: budgetDraft.type,
          category: budgetDraft.category,
          monthlyLimit,
          notes: budgetDraft.notes.trim(),
        },
        ...current.budgets,
      ],
    }));
    setBudgetDraft({
      type: budgetDraft.type,
      category: template.transactionCategories[budgetDraft.type][0],
      monthlyLimit: "",
      notes: "",
    });
  };

  const removeBudget = (id: string) => {
    setLedger((current) => ({
      ...withAudit(current, "deleted", "budget", id, "Removed budget."),
      budgets: current.budgets.filter((budget) => budget.id !== id),
    }));
  };

  const toggleChecklist = (id: string) => {
    setLedger((current) => ({
      ...current,
      settings: {
        ...current.settings,
        closingChecklist: current.settings.closingChecklist.map((task) =>
          task.id === id ? { ...task, done: !task.done } : task,
        ),
      },
    }));
  };

  const addChecklistTask = () => {
    const label = window.prompt("New closing checklist item");
    if (!label?.trim()) return;
    setLedger((current) => ({
      ...withAudit(current, "created", "checklist_task", "closing", "Added checklist item."),
      settings: {
        ...current.settings,
        closingChecklist: [
          ...current.settings.closingChecklist,
          { id: uid("task"), label: label.trim(), done: false },
        ],
      },
    }));
  };

  return (
    <Workspace title="Planning" icon={ClipboardCheck}>
      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <Panel title="Operating targets" icon={Target}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={`Cash reserve (${ledger.profile.currency})`}>
              <input
                inputMode="decimal"
                value={ledger.settings.lowCashReserve}
                onChange={(event) =>
                  updateSettings({ lowCashReserve: toNumber(event.target.value) })
                }
                className={inputClass}
              />
            </Field>
            <Field label={`Monthly savings (${ledger.profile.currency})`}>
              <input
                inputMode="decimal"
                value={ledger.settings.monthlySavingsTarget}
                onChange={(event) =>
                  updateSettings({ monthlySavingsTarget: toNumber(event.target.value) })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Data steward">
              <input
                value={ledger.settings.dataSteward}
                onChange={(event) => updateSettings({ dataSteward: event.target.value })}
                className={inputClass}
              />
            </Field>
            <MiniFact
              label="Reserve gap"
              value={formatMoney(totals.reserveGap, ledger.profile.currency)}
            />
          </div>
        </Panel>

        <Panel title="Backup and portability" icon={DatabaseBackup}>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="flex items-center justify-center gap-2 rounded-md bg-stone-950 px-4 py-3 text-sm font-bold text-white"
            >
              <Download size={16} />
              Export JSON backup
            </button>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-4 py-3 text-sm font-bold text-stone-800">
              <Upload size={16} />
              Import JSON backup
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onImportBackup(file);
                  event.currentTarget.value = "";
                }}
              />
            </label>
          </div>
          <p className="mt-3 text-sm leading-6 text-stone-600">
            Backups keep the local-first model useful while teaching production habits:
            portability, recovery, and explicit data ownership.
          </p>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <FormPanel title="Add monthly budget" actionLabel="Save budget" actionIcon={Plus} onSubmit={addBudget}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Type">
              <select
                value={budgetDraft.type}
                onChange={(event) => {
                  const type = event.target.value as BudgetType;
                  setBudgetDraft({
                    ...budgetDraft,
                    type,
                    category: template.transactionCategories[type][0],
                  });
                }}
                className={inputClass}
              >
                <option value="expense">Expense limit</option>
                <option value="income">Income target</option>
              </select>
            </Field>
            <Field label="Category">
              <select
                value={budgetDraft.category}
                onChange={(event) =>
                  setBudgetDraft({ ...budgetDraft, category: event.target.value })
                }
                className={inputClass}
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </Field>
            <Field label={`Amount (${ledger.profile.currency})`}>
              <input
                inputMode="decimal"
                value={budgetDraft.monthlyLimit}
                onChange={(event) =>
                  setBudgetDraft({ ...budgetDraft, monthlyLimit: event.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Notes">
              <input
                value={budgetDraft.notes}
                onChange={(event) =>
                  setBudgetDraft({ ...budgetDraft, notes: event.target.value })
                }
                className={inputClass}
              />
            </Field>
          </div>
        </FormPanel>

        <Panel title="Daily closing checklist" icon={ClipboardCheck}>
          <div className="space-y-2">
            {ledger.settings.closingChecklist.map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleChecklist(task.id)}
                className={`flex w-full items-center gap-3 rounded-md border p-3 text-left text-sm font-bold ${
                  task.done
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-stone-200 bg-white text-stone-800"
                }`}
              >
                <span
                  className={`grid size-6 place-items-center rounded-md border ${
                    task.done ? "border-emerald-500 bg-emerald-600 text-white" : "border-stone-300"
                  }`}
                >
                  {task.done ? <Check size={14} /> : null}
                </span>
                {task.label}
              </button>
            ))}
            <button
              type="button"
              onClick={addChecklistTask}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-stone-300 bg-white px-3 py-2 text-sm font-bold text-stone-700"
            >
              <Plus size={15} />
              Add checklist item
            </button>
          </div>
        </Panel>
      </section>

      <Panel title="Budgets" icon={BarChart3}>
        <div className="grid gap-3 md:grid-cols-2">
          {ledger.budgets.map((budget) => (
            <div key={budget.id} className="rounded-md border border-stone-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-base font-black text-stone-950">{budget.category}</p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-wide text-stone-500">
                    {budget.type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeBudget(budget.id)}
                  className="grid size-8 place-items-center rounded-md border border-stone-300 text-stone-500 hover:bg-stone-100"
                  title="Remove"
                >
                  <X size={15} />
                </button>
              </div>
              <p className="mt-3 text-2xl font-black text-stone-950">
                {formatMoney(budget.monthlyLimit, ledger.profile.currency)}
              </p>
              {budget.notes ? (
                <p className="mt-2 text-sm leading-6 text-stone-600">{budget.notes}</p>
              ) : null}
            </div>
          ))}
        </div>
      </Panel>
    </Workspace>
  );
}

function FutureMode({
  mode,
  onBack,
  currency,
}: {
  mode: BusinessMode;
  onBack: () => void;
  currency: string;
}) {
  const isGrowing = mode === "growing_local";
  const title = isGrowing ? "Growing Local Business" : "Small Enterprise";
  const Icon = isGrowing ? TrendingUp : Users;
  const flows = isGrowing
    ? [
        ["Customers and suppliers", "Credit, debt, order history, and repeat buyers."],
        ["Jobs and batches", "Work orders, customer rice lots, animal batches, and field cycles."],
        ["Simple helpers", "Optional assignments without a full HR layer."],
      ]
    : [
        ["Roles and permissions", "Owner, manager, worker, accountant, and viewer access."],
        ["SOPs and routines", "Reusable operating steps for repeated work."],
        ["Budgets and locations", `Budgets in ${currency}, multiple sites, and stronger reports.`],
      ];
  const [selectedFlow, setSelectedFlow] = useState(flows[0][0]);

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-md bg-stone-950 text-white">
              <Icon size={22} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
                Future mode
              </p>
              <h2 className="text-2xl font-black tracking-normal text-stone-950">
                {title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 rounded-md bg-stone-950 px-4 py-2 text-sm font-bold text-white"
          >
            <Home size={16} />
            Return to simple
          </button>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {flows.map(([flowTitle, description]) => (
          <div key={flowTitle} className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-4 grid size-10 place-items-center rounded-md bg-[#edf6f0] text-emerald-700">
              <LockKeyhole size={18} />
            </div>
            <h3 className="text-lg font-black text-stone-950">{flowTitle}</h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">{description}</p>
            <button
              type="button"
              onClick={() => setSelectedFlow(flowTitle)}
              className="mt-5 flex w-full items-center justify-between rounded-md border border-stone-300 px-3 py-2 text-sm font-bold text-stone-700"
            >
              <span>{selectedFlow === flowTitle ? "Flow selected" : "Open flow shell"}</span>
              <ChevronRight size={16} />
            </button>
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Flow shell
            </p>
            <h3 className="text-xl font-black tracking-normal text-stone-950">
              {selectedFlow}
            </h3>
          </div>
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-bold text-stone-600">
            Later phase
          </span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          {["Overview", "Records", "Reports"].map((item) => (
            <div key={item} className="rounded-md border border-dashed border-stone-300 bg-[#fbfaf7] p-4">
              <p className="text-sm font-black text-stone-950">{item}</p>
              <p className="mt-2 text-sm leading-6 text-stone-600">
                {item === "Overview"
                  ? "Summary cards and outstanding work."
                  : item === "Records"
                    ? "Structured rows connected to the phase-one ledger."
                    : "Rollups for cash, stock, jobs, and people."}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-dashed border-stone-300 bg-[#fbfaf7] p-5">
        <div className="flex items-start gap-3">
          <Wrench size={20} className="mt-0.5 shrink-0 text-stone-500" />
          <div>
            <h3 className="text-base font-black text-stone-950">Extension point</h3>
            <p className="mt-1 text-sm leading-6 text-stone-600">
              Phase one keeps records in one local-operation ledger. Later modes can
              attach customers, suppliers, jobs, permissions, and teams to the same
              workspace without changing the basic money, stock, asset, and log
              records.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function Workspace({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof LayoutDashboard;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-md bg-stone-950 text-white">
            <Icon size={20} />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-stone-500">
              Simple Local Operation
            </p>
            <h2 className="text-2xl font-black tracking-normal text-stone-950">
              {title}
            </h2>
          </div>
        </div>
      </section>
      {children}
    </div>
  );
}

function FormPanel({
  title,
  actionLabel,
  actionIcon: Icon,
  onSubmit,
  children,
}: {
  title: string;
  actionLabel: string;
  actionIcon: typeof Plus;
  onSubmit: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-black tracking-normal text-stone-950">{title}</h3>
        <button
          type="button"
          onClick={onSubmit}
          className="flex items-center gap-2 rounded-md bg-stone-950 px-4 py-2 text-sm font-bold text-white"
        >
          <Icon size={16} />
          {actionLabel}
        </button>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Panel({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof LayoutDashboard;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-stone-200 bg-[#fbfaf7] p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <Icon size={18} className="text-stone-500" />
        <h3 className="text-lg font-black tracking-normal text-stone-950">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof LayoutDashboard;
  tone: "green" | "red" | "blue" | "amber";
}) {
  const toneClass = {
    green: "bg-emerald-50 text-emerald-700",
    red: "bg-rose-50 text-rose-700",
    blue: "bg-sky-50 text-sky-700",
    amber: "bg-amber-50 text-amber-700",
  }[tone];

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-bold text-stone-500">{label}</p>
        <div className={`grid size-9 place-items-center rounded-md ${toneClass}`}>
          <Icon size={18} />
        </div>
      </div>
      <p className="mt-4 break-words text-3xl font-black tracking-normal text-stone-950">
        {value}
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="space-y-1">
      <span className="text-xs font-bold uppercase tracking-wide text-stone-500">
        {label}
      </span>
      {children}
    </label>
  );
}

function RecordRow({
  title,
  subtitle,
  amount,
  positive,
}: {
  title: string;
  subtitle: string;
  amount: string;
  positive: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border border-stone-200 bg-white p-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-stone-950">{title}</p>
        <p className="mt-1 truncate text-xs font-semibold text-stone-500">{subtitle}</p>
      </div>
      <p
        className={`shrink-0 text-sm font-black ${
          positive ? "text-emerald-700" : "text-rose-700"
        }`}
      >
        {positive ? "+" : "-"}
        {amount}
      </p>
    </div>
  );
}

function StockCard({ item }: { item: InventoryItem }) {
  const low = item.quantity <= item.reorderLevel;
  return (
    <div
      className={`rounded-md border p-3 ${
        low ? "border-amber-200 bg-amber-50" : "border-stone-200 bg-white"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-black text-stone-950">{item.name}</p>
          <p className="mt-1 text-xs font-semibold text-stone-500">{item.category}</p>
        </div>
        {low ? (
          <AlertTriangle size={16} className="shrink-0 text-amber-600" />
        ) : (
          <Check size={16} className="shrink-0 text-emerald-600" />
        )}
      </div>
      <p className="mt-3 text-2xl font-black text-stone-950">
        {item.quantity}
        <span className="ml-1 text-xs font-bold text-stone-500">{item.unit}</span>
      </p>
    </div>
  );
}

function MiniFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-stone-50 p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-stone-500">{label}</p>
      <p className="mt-1 text-sm font-black text-stone-950">{value}</p>
    </div>
  );
}

function EmptyLine({ text }: { text: string }) {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-3 text-sm font-semibold text-stone-500">
      {text}
    </div>
  );
}

const inputClass =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-950 outline-none ring-emerald-500/20 transition focus:border-emerald-600 focus:ring-4";
