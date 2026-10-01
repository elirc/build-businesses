import type { Workspace } from "./ledger-schema";

export type Contact = Workspace["contacts"][number];
export type ContactRole = Contact["role"];
export const CONTACT_ROLES = ["customer", "supplier", "helper", "lender", "other"] as const satisfies readonly ContactRole[];

/**
 * Derived presentation: the rows the People table shows for a role and a literal query.
 * The query is plain text (no pattern engine): "[" and ".*" match themselves.
 * The accepted collection stays the only source of truth; nothing here is persisted.
 */
export function matchContacts(contacts: readonly Contact[], role: ContactRole | "all", query: string): Contact[] {
  const needle = query.toLocaleLowerCase("en-US");
  return contacts.filter(
    (c) =>
      (role === "all" || c.role === role) &&
      Object.values(c).some((value) => String(value).toLocaleLowerCase("en-US").includes(needle)),
  );
}

/** Clamp a 1-based page into the range the current match count allows. */
export function clampPage(page: number, count: number, pageSize = 12): { pageCount: number; currentPage: number } {
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  return { pageCount, currentPage: Math.min(Math.max(1, page), pageCount) };
}
