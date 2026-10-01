"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { operationTemplates, type OperationType } from "@/lib/local-business";
import { type Command, totals } from "@/lib/ledger-domain";
import { CONTACT_ROLES, clampPage, matchContacts, type ContactRole } from "@/lib/contact-filter";
import {
  createWorkspace,
  migrate,
  partialTransactions,
  type Reconciliation,
} from "@/lib/ledger-migration";
import {
  csvCell,
  localDay,
  MAX_BYTES,
  message,
  paid,
  quantity,
  type Entity,
  type EntityRecord,
  type Workspace,
} from "@/lib/ledger-schema";
import {
  expected,
  LEGACY_KEY,
  LedgerRepository,
  type Expected,
} from "@/lib/ledger-storage";
import {
  fields,
  initialDraft,
  labels,
  movementFields,
  parseDraft,
  paymentFields,
  profileFields,
  recordTitle,
  referenceOptions,
  settingsFields,
  type Field,
} from "@/lib/ledger-fields";

type View = "overview" | Entity | "planning" | "history" | "backups";
type Draft = {
  kind: "record" | "payment" | "movement" | "profile" | "settings";
  entity?: Entity;
  id?: string;
  reference: Expected;
  fields: Field[];
  values: Record<string, string>;
  initial: string;
};
type Review = {
  name: string;
  raw: string;
  candidate: Workspace | null;
  partials: { id: string; description: string; amount: number }[];
  answers: Reconciliation;
  legacy: boolean;
};
const money = (cents: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    cents / 100,
  );
const units = (milli: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(
    milli / 1000,
  );
function download(name: string, raw: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([raw], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Controls({
  definitions,
  values,
  workspace,
  onChange,
}: {
  definitions: Field[];
  values: Record<string, string>;
  workspace: Workspace;
  onChange: (key: string, value: string) => void;
}) {
  return (
    <div className="form-grid">
      {definitions.map((f) => (
        <label className={f.kind === "textarea" ? "wide" : ""} key={f.key}>
          {f.label}
          {f.required ? " *" : ""}
          {f.kind === "select" ? (
            <select
              aria-label={f.label}
              value={values[f.key]}
              onChange={(e) => onChange(f.key, e.target.value)}
              required={f.required}
            >
              {f.reference && <option value="">No linked record</option>}
              {f.options?.map((o) => (
                <option key={o}>{o}</option>
              ))}
              {referenceOptions(workspace, f).map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          ) : f.kind === "textarea" ? (
            <textarea
              aria-label={f.label}
              value={values[f.key]}
              onChange={(e) => onChange(f.key, e.target.value)}
              maxLength={2000}
              required={f.required}
            />
          ) : (
            <input
              aria-label={f.label}
              type={f.kind === "date" ? "date" : "text"}
              inputMode={
                f.kind === "money" || f.kind === "quantity"
                  ? "decimal"
                  : undefined
              }
              value={values[f.key]}
              onChange={(e) => onChange(f.key, e.target.value)}
              maxLength={160}
              required={f.required}
            />
          )}
        </label>
      ))}
    </div>
  );
}
export default function LocalOperationsApp() {
  const repository = useRef<LedgerRepository | null>(null),
    busyRef = useRef(false);
  const changeChannel = useRef<BroadcastChannel | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("Opening local records...");
  const [view, setView] = useState<View>("overview"),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [role, setRole] = useState<ContactRole | "all">("all"),
    [draft, setDraft] = useState<Draft | null>(null),
    [review, setReview] = useState<Review | null>(null);
  const [legacy, setLegacy] = useState<string | null>(null),
    [operation, setOperation] = useState<OperationType>("pig_raising"),
    [today, setToday] = useState(localDay);
  const [externalChange, setExternalChange] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(false);
  const dirty = !!draft && JSON.stringify(draft.values) !== draft.initial;
  useEffect(() => {
    let cancelled = false;
    let opened: LedgerRepository | null = null;
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("localops-changes")
        : null;
    if (channel) channel.onmessage = () => setExternalChange(true);
    changeChannel.current = channel;
    void LedgerRepository.open()
      .then(async (repo) => {
        opened = repo;
        if (cancelled) {
          repo.close();
          return;
        }
        repository.current = repo;
        setStorageAvailable(true);
        try {
          const saved = await repo.read();
          if (cancelled) return;
          setWorkspace(saved);
          try {
            setLegacy(localStorage.getItem(LEGACY_KEY));
          } catch {
            setNotice(
              "Older browser storage could not be read. It has not been changed.",
            );
            setReady(true);
            return;
          }
          setNotice(
            saved
              ? "Local records loaded. Export backups regularly."
              : "Choose an empty workspace or review fictional practice records.",
          );
        } catch (error) {
          if (!cancelled)
            setNotice(
              `Stored data needs review: ${message(error)} Use Download stored data; no reset has occurred.`,
            );
        }
        if (!cancelled) setReady(true);
      })
      .catch((error) => {
        if (!cancelled) {
          setNotice(message(error));
          setReady(true);
        }
      });
    const clock = setInterval(() => setToday(localDay()), 60_000);
    return () => {
      cancelled = true;
      opened?.close();
      repository.current = null;
      channel?.close();
      if (changeChannel.current === channel) changeChannel.current = null;
      clearInterval(clock);
    };
  }, []);
  useEffect(() => {
    const before = (e: BeforeUnloadEvent) => {
      if (dirty || busy) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", before);
    return () => window.removeEventListener("beforeunload", before);
  }, [dirty, busy]);
  function announce() {
    // A BroadcastChannel does not deliver a message back to its sending object.
    // Reuse this tab's listener instead of opening a second object in the same tab.
    changeChannel.current?.postMessage("changed");
  }
  async function run(action: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setNotice(message(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }
  function mayLeave() {
    return (
      !dirty ||
      confirm(
        "Discard the unsaved form? Export your draft first if you need it.",
      )
    );
  }
  function navigate(next: View) {
    if (busyRef.current || !mayLeave()) return;
    setDraft(null);
    setView(next);
    setQuery("");
    setPage(1);
  }
  async function refresh() {
    await run(async () => {
      const saved = await repository.current!.read();
      setWorkspace(saved);
      setExternalChange(false);
      setNotice(
        "Current records loaded. An open draft still uses its earlier revision until you explicitly review it.",
      );
    });
  }
  function openDraft(kind: Draft["kind"], entity?: Entity, row?: EntityRecord) {
    if (!workspace || busyRef.current || !mayLeave()) return;
    const definitions =
      kind === "record"
        ? fields[entity!]
        : kind === "payment"
          ? paymentFields
          : kind === "movement"
            ? movementFields
            : kind === "profile"
              ? profileFields
              : settingsFields;
    const source =
      kind === "record"
        ? row
        : kind === "profile"
          ? workspace.profile
          : kind === "settings"
            ? {
                ...workspace.settings,
                checklistLabels: workspace.settings.checklistLabels.join("\n"),
              }
            : undefined;
    const values = initialDraft(definitions, source);
    setDraft({
      kind,
      entity,
      id: row?.id,
      reference: expected(workspace),
      fields: definitions,
      values,
      initial: JSON.stringify(values),
    });
    setNotice("Complete the form, then save. Failed saves retain your draft.");
  }
  async function saveDraft(e: FormEvent) {
    e.preventDefault();
    if (!draft || !workspace) return;
    const active = draft;
    await run(async () => {
      const data = parseDraft(active.fields, active.values);
      let command: Command;
      if (active.kind === "record")
        command = { type: "save", entity: active.entity!, id: active.id, data };
      else if (active.kind === "payment")
        command = {
          type: "payment",
          transactionId: active.id!,
          date: String(data.date),
          amountCents: Number(data.amountCents),
          notes: String(data.notes),
        };
      else if (active.kind === "movement")
        command = {
          type: "movement",
          itemId: active.id!,
          date: String(data.date),
          deltaMilli: Number(data.deltaMilli),
          reason: String(data.reason),
          notes: String(data.notes),
        };
      else if (active.kind === "profile") command = { type: "profile", data };
      else
        command = {
          type: "settings",
          data: {
            ...data,
            checklistLabels: String(data.checklistLabels)
              .split("\n")
              .map((v) => v.trim())
              .filter(Boolean),
          },
        };
      const saved = await repository.current!.command(
        active.reference,
        command,
      );
      setWorkspace(saved);
      setDraft(null);
      setNotice("Saved to this browser.");
      announce();
    });
  }
  async function perform(command: Command, prompt?: string) {
    if (!workspace || !mayLeave() || (prompt && !confirm(prompt))) return;
    await run(async () => {
      const saved = await repository.current!.command(
        expected(workspace),
        command,
      );
      setWorkspace(saved);
      setDraft(null);
      setNotice("Change saved to this browser.");
      announce();
    });
  }
  function rebaseDraft() {
    if (!draft || !workspace) return;
    if (draft.reference.workspaceId !== workspace.workspaceId) {
      setNotice(
        "This draft belongs to a workspace that was replaced. Export it for manual review, then open a new form in the current workspace.",
      );
      return;
    }
    if (
      !confirm(
        "Review the current records shown above against your draft. Use the current workspace revision while retaining these form values?",
      )
    )
      return;
    if (
      draft.id &&
      draft.entity &&
      !workspace[draft.entity].some((r) => r.id === draft.id)
    ) {
      setNotice(
        "This record was deleted. Export your draft; it cannot update a missing record.",
      );
      return;
    }
    setDraft({ ...draft, reference: expected(workspace) });
    setNotice(
      "Draft now uses the displayed workspace revision. Saving still checks for later changes.",
    );
  }
  function loadCurrent() {
    if (!draft || !workspace || !mayLeave()) return;
    if (draft.reference.workspaceId !== workspace.workspaceId) {
      setNotice(
        "This workspace was replaced. Export the old draft and open a new form.",
      );
      return;
    }
    const row = draft.entity
      ? workspace[draft.entity].find((r) => r.id === draft.id)
      : undefined;
    if (draft.kind === "record" && draft.id && !row) {
      setNotice("Record no longer exists. Export the draft before closing.");
      return;
    }
    // The user explicitly discards the old form; preserve the target for stock/payment forms.
    const definitions = draft.fields;
    const source =
      draft.kind === "record"
        ? row
        : draft.kind === "profile"
          ? workspace.profile
          : draft.kind === "settings"
            ? {
                ...workspace.settings,
                checklistLabels: workspace.settings.checklistLabels.join("\n"),
              }
            : undefined;
    const values = initialDraft(definitions, source);
    setDraft({
      ...draft,
      values,
      initial: JSON.stringify(values),
      reference: expected(workspace),
    });
  }
  function inspect(raw: string, name: string, isLegacy = false) {
    try {
      const partials = partialTransactions(raw);
      const candidate = partials.length ? null : migrate(raw);
      setReview({
        raw,
        name,
        candidate,
        partials,
        answers: {},
        legacy: isLegacy,
      });
      setNotice(
        partials.length
          ? "Enter the actual amount already paid for each partial record, then validate the migration."
          : "Review the workspace summary before accepting it.",
      );
    } catch (error) {
      setReview({
        raw,
        name,
        candidate: null,
        partials: [],
        answers: {},
        legacy: isLegacy,
      });
      setNotice(message(error));
    }
  }
  async function acceptReview() {
    if (!review?.candidate || !repository.current || !mayLeave()) return;
    if (
      !confirm(
        workspace
          ? "Replace current records with this reviewed workspace? A recovery snapshot will be retained. Export a separate backup first."
          : "Create the reviewed workspace in this browser?",
      )
    )
      return;
    await run(async () => {
      const saved = workspace
        ? await repository.current!.replace(
            expected(workspace),
            review.candidate!,
          )
        : await repository.current!.initialize(
            review.candidate!,
            review.legacy ? review.raw : undefined,
          );
      setWorkspace(saved);
      setReview(null);
      setDraft(null);
      setView("overview");
      setNotice(
        "Reviewed workspace saved. The old localStorage text was left untouched.",
      );
      announce();
    });
  }
  async function previewTemplate(sample: boolean) {
    if (!mayLeave()) return;
    try {
      const candidate = createWorkspace(operation, sample);
      setReview({
        raw: JSON.stringify(candidate, null, 2),
        name: sample ? "Fictional practice template" : "Empty workspace",
        candidate,
        partials: [],
        answers: {},
        legacy: false,
      });
      setNotice("Review these records before accepting the workspace.");
    } catch (error) {
      setNotice(message(error));
    }
  }
  const entity = (Object.keys(labels) as Entity[]).includes(view as Entity)
    ? (view as Entity)
    : null;
  const matching =
    workspace && entity === "contacts"
      ? matchContacts(workspace.contacts, role, query)
      : workspace && entity
      ? workspace[entity].filter((row) =>
          Object.values(row).some((value) =>
            String(value)
              .toLocaleLowerCase("en-US")
              .includes(query.toLocaleLowerCase("en-US")),
          ),
        )
      : [];
  const { pageCount, currentPage } = clampPage(page, matching.length),
    visible = matching.slice((currentPage - 1) * 12, currentPage * 12);
  const summary = workspace ? totals(workspace) : null;
  const currency = workspace?.profile.currency ?? "USD";
  return (
    <main>
      <header className="hero">
        <div className="eyebrow">LOCALOPS / DAILY OPERATIONS</div>
        <h1>
          {workspace?.profile.name ?? "A clearer picture of your working day."}
        </h1>
        <p>Money, stock and everyday work, kept together in this browser.</p>
        <div className="hero-note">
          Local workspace · export backups to keep a separate copy
        </div>
      </header>
      <div className="shell">
        <div className="notice" role="status" aria-live="polite">
          {busy ? "Saving or reading local records... " : ""}
          {notice}
        </div>
        {externalChange && (
          <p className="muted">
            Another tab saved changes. Refresh to review them; any open draft
            stays in this tab.
          </p>
        )}
        {!ready ? (
          <section className="panel">
            <h2>Opening records</h2>
            <p>Please wait while browser storage is checked.</p>
          </section>
        ) : (
          <>
            <div className="toolbar">
              <button
                disabled={busy || !storageAvailable}
                onClick={() => void refresh()}
              >
                Refresh records
              </button>
              <button
                disabled={busy || !workspace}
                onClick={() => {
                  if (workspace)
                    download(
                      "localops-backup.json",
                      JSON.stringify(workspace, null, 2),
                    );
                }}
              >
                Export workspace
              </button>
              <button
                disabled={busy || !storageAvailable}
                onClick={() =>
                  void run(async () =>
                    download(
                      "localops-stored-data.json",
                      await repository.current!.exportStored(),
                    ),
                  )
                }
              >
                Download stored data
              </button>
              {workspace && (
                <span>
                  Revision {workspace.revision} · {currency}
                </span>
              )}
            </div>
            {workspace && (
              <nav aria-label="Workspace sections">
                {(
                  [
                    "overview",
                    ...Object.keys(labels),
                    "planning",
                    "history",
                    "backups",
                  ] as View[]
                ).map((key) => (
                  <button
                    key={key}
                    disabled={busy}
                    aria-current={view === key ? "page" : undefined}
                    onClick={() => navigate(key)}
                  >
                    {key === "overview"
                      ? "Overview"
                      : key === "planning"
                        ? "Planning"
                        : key === "history"
                          ? "Activity"
                          : key === "backups"
                            ? "Backups"
                            : labels[key as Entity]}
                  </button>
                ))}
              </nav>
            )}
            {(!workspace || view === "backups") && (
              <section className="panel">
                <div className="eyebrow">START / RESTORE</div>
                <h2>
                  {workspace
                    ? "Backups and replacement"
                    : "Choose your starting point"}
                </h2>
                <p>
                  Empty workspaces contain no sales or stock. Practice templates
                  contain fictional records. Importing or changing templates
                  requires review before any records are replaced.
                </p>
                <fieldset disabled={busy || !storageAvailable}>
                  <div className="toolbar">
                    <label>
                      Operation template
                      <select
                        aria-label="Operation template"
                        value={operation}
                        onChange={(e) =>
                          setOperation(e.target.value as OperationType)
                        }
                      >
                        {operationTemplates.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button onClick={() => void previewTemplate(false)}>
                      Review empty workspace
                    </button>
                    <button onClick={() => void previewTemplate(true)}>
                      Review practice template
                    </button>
                  </div>
                  <label className="file-label">
                    Review a backup file
                    <input
                      aria-label="Review backup file"
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        if (file.size > MAX_BYTES) {
                          setNotice("File exceeds the 8 MiB limit.");
                          return;
                        }
                        void file
                          .text()
                          .then((raw) => inspect(raw, file.name))
                          .catch((error) => setNotice(message(error)));
                      }}
                    />
                  </label>
                  {legacy !== null && (
                    <div className="callout">
                      <h3>Earlier LocalOps records found</h3>
                      <p>
                        The earlier localStorage data remains untouched. Review
                        it here to migrate supported schema 2 records.
                      </p>
                      <button
                        onClick={() =>
                          inspect(legacy, "Earlier localStorage records", true)
                        }
                      >
                        Review earlier records
                      </button>
                      <button
                        onClick={() =>
                          download(
                            "localops-original-storage.txt",
                            legacy,
                            "text/plain",
                          )
                        }
                      >
                        Download original text
                      </button>
                    </div>
                  )}
                  <button
                    onClick={() =>
                      void run(async () => {
                        const backups = await repository.current!.backups();
                        download(
                          "localops-recovery-snapshots.json",
                          JSON.stringify(backups, null, 2),
                        );
                        setNotice(
                          `Exported ${backups.length} retained recovery snapshots. Each raw field contains one original workspace.`,
                        );
                      })
                    }
                  >
                    Export recovery snapshots
                  </button>
                </fieldset>
              </section>
            )}
            {review && (
              <section className="panel review">
                <div className="eyebrow">REVIEW BEFORE ACCEPTING</div>
                <h2>{review.name}</h2>
                <p>The current workspace has not changed.</p>
                <button
                  disabled={busy}
                  onClick={() =>
                    download("localops-reviewed-source.json", review.raw)
                  }
                >
                  Download source text
                </button>
                {review.partials.length > 0 && (
                  <fieldset disabled={busy}>
                    <legend>Reconcile earlier partial payments</legend>
                    <p>
                      The old app stored a label without an amount. Use your
                      actual records; this app cannot infer the missing amount
                      or historical payment date.
                    </p>
                    {review.partials.map((p) => (
                      <label key={p.id}>
                        {p.description} · total {p.amount}
                        <input
                          aria-label={`Already paid: ${p.description}`}
                          inputMode="decimal"
                          value={review.answers[p.id] ?? ""}
                          onChange={(e) =>
                            setReview({
                              ...review,
                              candidate: null,
                              answers: {
                                ...review.answers,
                                [p.id]: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                    ))}
                    <button
                      onClick={() => {
                        try {
                          setReview({
                            ...review,
                            candidate: migrate(review.raw, review.answers),
                          });
                          setNotice(
                            "Migration validated. Review the summary before accepting.",
                          );
                        } catch (error) {
                          setNotice(message(error));
                        }
                      }}
                    >
                      Validate reconciliation
                    </button>
                  </fieldset>
                )}
                {review.candidate && (
                  <>
                    <h3>
                      {review.candidate.profile.name} ·{" "}
                      {review.candidate.profile.currency}
                    </h3>
                    <div className="stats">
                      {(Object.keys(labels) as Entity[]).map((key) => (
                        <div key={key}>
                          <strong>{review.candidate![key].length}</strong>
                          <span>{labels[key]}</span>
                        </div>
                      ))}
                    </div>
                    <p>
                      {review.candidate.payments.length} payment entries ·{" "}
                      {review.candidate.movements.length} stock movements ·{" "}
                      {review.candidate.auditEvents.length} activity entries.
                      Opening settlements preserve prior paid amounts without
                      inventing payment dates.
                    </p>
                    <button
                      className="primary"
                      disabled={busy || !storageAvailable}
                      onClick={() => void acceptReview()}
                    >
                      Use reviewed workspace
                    </button>
                  </>
                )}
                <button disabled={busy} onClick={() => setReview(null)}>
                  Cancel review
                </button>
              </section>
            )}

            {workspace && summary && view === "overview" && (
              <>
                <section className="panel">
                  <div className="section-heading">
                    <div>
                      <div className="eyebrow">TODAY / {today}</div>
                      <h2>Your operating picture</h2>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => openDraft("profile")}
                    >
                      Edit business profile
                    </button>
                  </div>
                  <p>
                    Cash reflects recorded settlements. Receivables and payables
                    show amounts still outstanding.
                  </p>
                  <div className="stats">
                    {[
                      ["Recorded cash", summary.cash],
                      ["To collect", summary.receivable],
                      ["To pay", summary.payable],
                      ["Stock cost estimate", summary.inventoryValue],
                    ].map(([label, amount]) => (
                      <div key={String(label)}>
                        <span>{label}</span>
                        <strong>{money(Number(amount), currency)}</strong>
                      </div>
                    ))}
                  </div>
                  <p className="muted">
                    Cash starts at zero and includes migrated opening
                    settlements. This is an operating ledger, not a reconciled
                    bank balance. Stock value uses current unit cost; it is an
                    estimate.
                  </p>
                </section>
                <div className="two-columns">
                  <section className="panel">
                    <h2>Stock to review</h2>
                    {summary.lowStock.length ? (
                      summary.lowStock.map((i) => (
                        <div className="compact-row" key={i.id}>
                          <span>{i.name}</span>
                          <strong>
                            {units(quantity(workspace, i.id))} {i.unit}
                          </strong>
                        </div>
                      ))
                    ) : (
                      <p>No items at or below their reorder level.</p>
                    )}
                    <button
                      onClick={() => navigate("inventory")}
                      disabled={busy}
                    >
                      Open inventory
                    </button>
                  </section>
                  <section className="panel">
                    <h2>Due work</h2>
                    {workspace.reminders
                      .filter((r) => r.status === "open" && r.dueDate <= today)
                      .slice(0, 10)
                      .map((r) => (
                        <div className="compact-row" key={r.id}>
                          <span>{r.title}</span>
                          <span>{r.dueDate}</span>
                        </div>
                      ))}
                    <p>
                      {
                        workspace.reminders.filter(
                          (r) => r.status === "open" && r.dueDate <= today,
                        ).length
                      }{" "}
                      open reminders due today or earlier.
                    </p>
                    <button
                      onClick={() => navigate("reminders")}
                      disabled={busy}
                    >
                      Open reminders
                    </button>
                  </section>
                </div>
                <section className="panel">
                  <h2>Recorded commitments</h2>
                  <div className="stats">
                    <div>
                      <span>Income entered</span>
                      <strong>{money(summary.income, currency)}</strong>
                    </div>
                    <div>
                      <span>Expenses entered</span>
                      <strong>{money(summary.expense, currency)}</strong>
                    </div>
                    <div>
                      <span>Actually received</span>
                      <strong>{money(summary.received, currency)}</strong>
                    </div>
                    <div>
                      <span>Actually paid out</span>
                      <strong>{money(summary.paidOut, currency)}</strong>
                    </div>
                  </div>
                  <p>
                    Entering a sale or expense does not move cash. Open its
                    money record and add a payment when it is settled.
                  </p>
                </section>
              </>
            )}
            {workspace && entity && (
              <section className="panel">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">
                      RECORDS / {workspace[entity].length} TOTAL
                    </div>
                    <h2>{labels[entity]}</h2>
                  </div>
                  <button
                    className="primary"
                    disabled={busy}
                    onClick={() => openDraft("record", entity)}
                  >
                    New record
                  </button>
                </div>
                <p>
                  {entity === "transactions"
                    ? "Create an unpaid record, then record each actual payment. Settled history is retained."
                    : entity === "inventory"
                      ? "Keep opening stock separate from adjustments. Each adjustment needs a reason; stock cannot fall below zero."
                      : entity === "reminders"
                        ? "Completing a repeating reminder creates one next occurrence. Monthly schedules retain their original day where possible. Twice weekly alternates three and four days."
                        : entity === "budgets"
                          ? "Income targets and expense limits use recorded transaction dates and matching category names."
                          : "Create, review and edit records. Referenced records stay available for business history."}
                </p>
                <div className="toolbar">
                  <label className="grow">
                    Search records
                    <input
                      aria-label="Search records"
                      value={query}
                      maxLength={160}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setPage(1);
                      }}
                    />
                  </label>
                  {entity === "contacts" && (
                    <label>
                      Role
                      <select
                        aria-label="Filter by role"
                        value={role}
                        onChange={(e) => {
                          setRole(e.target.value as ContactRole | "all");
                          setPage(1);
                        }}
                      >
                        <option value="all">All roles</option>
                        {CONTACT_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <button
                    disabled={busy}
                    onClick={() => {
                      const columns = fields[entity].map((f) => f.key);
                      const rows = matching.map((row) => {
                        const data = row as unknown as Record<string, unknown>;
                        return columns
                          .map((key) => csvCell(data[key]))
                          .join(",");
                      });
                      download(
                        `localops-${entity}.csv`,
                        [columns.map(csvCell).join(","), ...rows].join("\r\n"),
                        "text/csv;charset=utf-8",
                      );
                    }}
                  >
                    Export matching CSV
                  </button>
                </div>
                <p className="muted">
                  {matching.length} matching records · amounts in CSV columns
                  ending Cents use cents; quantities ending Milli use
                  thousandths.
                </p>
                <div className="record-list">
                  {visible.map((row) => (
                    <article className="record" key={row.id}>
                      <div>
                        <h3>{recordTitle(row)}</h3>
                        <RecordSummary row={row} workspace={workspace} />
                        <span className="muted">Version {row.version}</span>
                      </div>
                      <div className="record-actions">
                        <button
                          disabled={busy}
                          onClick={() => openDraft("record", entity, row)}
                        >
                          Edit
                        </button>
                        <button
                          disabled={busy}
                          className="danger"
                          onClick={() =>
                            void perform(
                              { type: "delete", entity, id: row.id },
                              `Delete ${recordTitle(row)}? Referenced or settled history cannot be deleted.`,
                            )
                          }
                        >
                          Delete
                        </button>
                        {entity === "transactions" && (
                          <button
                            disabled={busy}
                            onClick={() => openDraft("payment", entity, row)}
                          >
                            Add payment
                          </button>
                        )}
                        {entity === "inventory" && (
                          <button
                            disabled={busy}
                            onClick={() => openDraft("movement", entity, row)}
                          >
                            Adjust stock
                          </button>
                        )}
                        {entity === "reminders" &&
                          "status" in row &&
                          row.status === "open" && (
                            <button
                              disabled={busy}
                              onClick={() =>
                                void perform({ type: "complete", id: row.id })
                              }
                            >
                              Complete
                            </button>
                          )}
                      </div>
                    </article>
                  ))}
                </div>
                {!matching.length && (
                  <div className="empty">
                    {query
                      ? "No records match this literal search."
                      : "No records yet. Add the first one to start this part of your ledger."}
                  </div>
                )}
                <div className="pagination">
                  <button
                    disabled={busy || currentPage === 1}
                    onClick={() => setPage(currentPage - 1)}
                  >
                    Previous
                  </button>
                  <span>
                    Page {currentPage} of {pageCount}
                  </span>
                  <button
                    disabled={busy || currentPage === pageCount}
                    onClick={() => setPage(currentPage + 1)}
                  >
                    Next
                  </button>
                </div>
                {entity === "transactions" && workspace.payments.length > 0 && (
                  <details>
                    <summary>Recent payment history</summary>
                    {workspace.payments
                      .slice(-20)
                      .reverse()
                      .map((p) => (
                        <div className="compact-row" key={p.id}>
                          <span>
                            {
                              workspace.transactions.find(
                                (t) => t.id === p.transactionId,
                              )?.description
                            }{" "}
                            · {p.date}
                          </span>
                          <strong>{money(p.amountCents, currency)}</strong>
                          <span>{p.notes}</span>
                        </div>
                      ))}
                    <p>Export the workspace to retain every payment entry.</p>
                  </details>
                )}
                {entity === "inventory" && workspace.movements.length > 0 && (
                  <details>
                    <summary>Recent stock movement history</summary>
                    {workspace.movements
                      .slice(-20)
                      .reverse()
                      .map((m) => (
                        <div className="compact-row" key={m.id}>
                          <span>
                            {
                              workspace.inventory.find((i) => i.id === m.itemId)
                                ?.name
                            }{" "}
                            · {m.date}
                          </span>
                          <strong>{units(m.deltaMilli)}</strong>
                          <span>{m.reason}</span>
                        </div>
                      ))}
                    <p>Export the workspace to retain every movement.</p>
                  </details>
                )}
              </section>
            )}
            {workspace && view === "planning" && (
              <>
                <section className="panel">
                  <div className="section-heading">
                    <div>
                      <div className="eyebrow">DAILY CLOSING</div>
                      <h2>{today}</h2>
                    </div>
                    <button
                      disabled={busy}
                      onClick={() => openDraft("settings")}
                    >
                      Edit planning settings
                    </button>
                  </div>
                  <p>
                    Each local date gets a separate checklist when first
                    updated. Prior days remain in the workspace export.
                  </p>
                  {(
                    workspace.closings.find((c) => c.date === today)?.tasks ??
                    workspace.settings.checklistLabels.map((label, index) => ({
                      id: `task-${index + 1}`,
                      label,
                      done: false,
                    }))
                  ).map((t) => (
                    <label className="check-row" key={t.id}>
                      <input
                        aria-label={t.label}
                        type="checkbox"
                        checked={t.done}
                        disabled={busy}
                        onChange={(e) =>
                          void perform({
                            type: "closing",
                            date: today,
                            taskId: t.id,
                            done: e.target.checked,
                          })
                        }
                      />
                      {t.label}
                    </label>
                  ))}
                  <p>
                    Cash reserve target:{" "}
                    {money(workspace.settings.lowCashReserveCents, currency)}.
                    Monthly savings target:{" "}
                    {money(
                      workspace.settings.monthlySavingsTargetCents,
                      currency,
                    )}
                    . Targets are planning notes, not recorded transfers.
                  </p>
                </section>
                <section className="panel">
                  <h2>Budget review · {today.slice(0, 7)}</h2>
                  {workspace.budgets.map((b) => {
                    const actual = workspace.transactions
                      .filter(
                        (t) =>
                          t.date.startsWith(today.slice(0, 7)) &&
                          t.type === b.type &&
                          t.category.toLowerCase() === b.category.toLowerCase(),
                      )
                      .reduce((sum, t) => sum + t.amountCents, 0);
                    return (
                      <div className="compact-row" key={b.id}>
                        <span>
                          {b.category} · {b.type}
                        </span>
                        <strong>
                          {money(actual, currency)} /{" "}
                          {money(b.monthlyLimitCents, currency)}
                        </strong>
                        <span>
                          {b.type === "expense" && actual > b.monthlyLimitCents
                            ? "Over planned limit"
                            : b.type === "income" &&
                                actual < b.monthlyLimitCents
                              ? "Below planned target"
                              : "Within plan"}
                        </span>
                      </div>
                    );
                  })}
                  <button disabled={busy} onClick={() => navigate("budgets")}>
                    Manage budgets
                  </button>
                </section>
                <section className="panel">
                  <h2>Earlier closing records</h2>
                  {workspace.closings
                    .slice(-14)
                    .reverse()
                    .map((c) => (
                      <details key={c.id}>
                        <summary>
                          {c.date} · {c.tasks.filter((t) => t.done).length}/
                          {c.tasks.length} complete
                        </summary>
                        {c.tasks.map((t) => (
                          <p key={t.id}>
                            {t.done ? "Done" : "Open"} · {t.label}
                          </p>
                        ))}
                      </details>
                    ))}
                </section>
              </>
            )}
            {workspace && view === "history" && (
              <section className="panel">
                <div className="eyebrow">ACTIVITY HISTORY</div>
                <h2>Accepted changes</h2>
                <p>
                  The name on each entry is a local label, not an authenticated
                  identity. Export the workspace for the full history.
                </p>
                {workspace.auditEvents
                  .slice(-50)
                  .reverse()
                  .map((a) => (
                    <article className="history-row" key={a.id}>
                      <strong>
                        {a.action} · {a.entity}
                      </strong>
                      <p>{a.summary}</p>
                      <span>
                        {a.actor} · {new Date(a.at).toLocaleString()}
                      </span>
                    </article>
                  ))}
                <p>
                  Showing up to 50 latest entries from{" "}
                  {workspace.auditEvents.length} retained entries.
                </p>
              </section>
            )}
            {workspace && draft && (
              <section className="panel editor" aria-label="Record editor">
                <div className="eyebrow">
                  {draft.id ? "REVIEW / UPDATE" : "CREATE / SAVE"}
                </div>
                <div className="section-heading">
                  <h2>
                    {draft.kind === "record"
                      ? draft.id
                        ? "Edit record"
                        : "New record"
                      : draft.kind === "payment"
                        ? "Record actual payment"
                        : draft.kind === "movement"
                          ? "Adjust stock"
                          : draft.kind === "profile"
                            ? "Business profile"
                            : "Planning settings"}
                  </h2>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (mayLeave()) setDraft(null);
                    }}
                  >
                    Close editor
                  </button>
                </div>
                <p>
                  {draft.id && draft.entity
                    ? `For ${recordTitle(workspace[draft.entity].find((r) => r.id === draft.id) ?? ({ name: "a missing record" } as EntityRecord))}. `
                    : ""}
                  This draft uses workspace revision {draft.reference.revision}.{" "}
                  {dirty
                    ? "You have unsaved changes."
                    : "Changes save only when you submit the form."}
                </p>
                <form onSubmit={(e) => void saveDraft(e)}>
                  <fieldset disabled={busy}>
                    <Controls
                      definitions={draft.fields}
                      values={draft.values}
                      workspace={workspace}
                      onChange={(key, value) =>
                        setDraft({
                          ...draft,
                          values: { ...draft.values, [key]: value },
                        })
                      }
                    />
                    <div className="toolbar">
                      <button className="primary" type="submit">
                        Save record
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          download(
                            "localops-draft.json",
                            JSON.stringify(draft, null, 2),
                          )
                        }
                      >
                        Export draft
                      </button>
                      <button type="button" onClick={loadCurrent}>
                        Load current values
                      </button>
                      <button type="button" onClick={rebaseDraft}>
                        Use reviewed revision
                      </button>
                    </div>
                  </fieldset>
                </form>
                <p className="form-notice">{notice}</p>
                <p className="muted">
                  Drafts stay in this tab until saved or closed. Export before
                  leaving if you need a separate copy. A draft export supports
                  manual review; it is not a workspace backup.
                </p>
              </section>
            )}
          </>
        )}
        <footer>
          LocalOps Ledger · single-browser operating records · no bank
          connection or shared account access
        </footer>
      </div>
    </main>
  );
}
function RecordSummary({
  row,
  workspace,
}: {
  row: EntityRecord;
  workspace: Workspace;
}) {
  const currency = workspace.profile.currency;
  if ("amountCents" in row) {
    const settled = paid(workspace, row.id);
    return (
      <>
        <p>
          {row.date} · {row.type} · {row.category}
        </p>
        <p>
          {money(row.amountCents, currency)} total · {money(settled, currency)}{" "}
          settled · {money(row.amountCents - settled, currency)} outstanding
        </p>
        <p>
          {workspace.contacts.find((c) => c.id === row.contactId)?.name ??
            row.party}
        </p>
      </>
    );
  }
  if ("openingMilli" in row)
    return (
      <>
        <p>
          {units(quantity(workspace, row.id))} {row.unit} · reorder at{" "}
          {units(row.reorderMilli)}
        </p>
        <p>
          {money(row.unitCostCents, currency)} per {row.unit} · {row.category}
        </p>
      </>
    );
  if ("quantityMilli" in row)
    return (
      <>
        <p>
          {units(row.quantityMilli)} · {row.type} ·{" "}
          {row.status.replaceAll("_", " ")}
        </p>
        <p>
          {money(row.valueCents, currency)} recorded value · service{" "}
          {row.nextServiceDate || "not scheduled"}
        </p>
      </>
    );
  if ("dueDate" in row)
    return (
      <p>
        {row.dueDate} · {row.repeat} · {row.status}
        {row.parentId ? " · recurring occurrence" : ""}
      </p>
    );
  if ("monthlyLimitCents" in row)
    return (
      <p>
        {row.type} · {money(row.monthlyLimitCents, currency)} monthly
      </p>
    );
  if ("role" in row)
    return (
      <p>
        {row.role} · {row.phone || "No phone"} · {row.location || "No location"}
      </p>
    );
  return (
    <p>
      {row.date} · {row.category} ·{" "}
      {workspace.assets.find((a) => a.id === row.linkedAssetId)?.name ??
        "No linked asset"}
    </p>
  );
}
