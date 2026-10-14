import type { Priority, Role, SlaPolicy, Status, Ticket } from "./types";

export const STATUS_LABEL: Record<Status, string> = {
  new: "New",
  open: "Open",
  pending: "Pending",
  resolved: "Resolved",
  closed: "Closed",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const ROLE_LABEL: Record<Role, string> = {
  employee: "Employee",
  agent: "IT Support Agent",
  admin: "Administrator",
};

/** Allowed agent/admin status transitions. Reopen = resolved -> open. */
export const TRANSITIONS: Record<Status, Status[]> = {
  new: ["open", "pending", "resolved"],
  open: ["pending", "resolved"],
  pending: ["open", "resolved"],
  resolved: ["closed", "open"],
  closed: [],
};

export function canTransition(from: Status, to: Status): boolean {
  return TRANSITIONS[from].includes(to);
}

export function allowedTransitions(ticket: Ticket, role: Role, now: number, reopenWindowDays: number): Status[] {
  if (role === "employee") {
    return canReopen(ticket, now, reopenWindowDays) ? ["open"] : [];
  }
  return TRANSITIONS[ticket.status];
}

/** Employees may reopen resolved (not closed) tickets within the reopen window. */
export function canReopen(ticket: Ticket, now: number, reopenWindowDays: number): boolean {
  if (ticket.status !== "resolved" || ticket.resolvedAt == null) return false;
  return now - ticket.resolvedAt <= reopenWindowDays * 86_400_000;
}

export const DEFAULT_SLA: SlaPolicy[] = [
  { priority: "urgent", responseHours: 1, resolutionHours: 4 },
  { priority: "high", responseHours: 4, resolutionHours: 12 },
  { priority: "medium", responseHours: 8, resolutionHours: 24 },
  { priority: "low", responseHours: 24, resolutionHours: 48 },
];

export type SlaState = "on_track" | "at_risk" | "breached" | "met";

export interface SlaInfo {
  state: SlaState;
  dueAt: number;
  remainingMs: number;
}

/** At risk when less than 25% of the resolution window remains. */
export function slaInfo(ticket: Pick<Ticket, "priority" | "createdAt" | "resolvedAt" | "status">, policies: SlaPolicy[], now: number): SlaInfo {
  const p = policies.find((x) => x.priority === ticket.priority) ?? DEFAULT_SLA[3];
  const windowMs = p.resolutionHours * 3_600_000;
  const dueAt = ticket.createdAt + windowMs;
  const done = ticket.status === "resolved" || ticket.status === "closed";
  if (done) {
    const end = ticket.resolvedAt ?? now;
    return { state: end <= dueAt ? "met" : "breached", dueAt, remainingMs: dueAt - end };
  }
  const remainingMs = dueAt - now;
  if (remainingMs <= 0) return { state: "breached", dueAt, remainingMs };
  if (remainingMs < windowMs * 0.25) return { state: "at_risk", dueAt, remainingMs };
  return { state: "on_track", dueAt, remainingMs };
}

export function formatDuration(ms: number): string {
  const abs = Math.abs(ms);
  const m = Math.floor(abs / 60000);
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${mm}m`;
  return `${mm}m`;
}

export function canViewTicket(ticket: Ticket, userId: string, role: Role): boolean {
  return role !== "employee" || ticket.requesterId === userId;
}

export function toCsv(rows: Record<string, string | number>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h] ?? "")).join(","))].join("\n");
}

export function downloadCsv(filename: string, rows: Record<string, string | number>[]) {
  const blob = new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
