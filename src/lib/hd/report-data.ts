import { z } from "zod";
import { slaInfo } from "./rules";
import type { SlaPolicy, Ticket } from "./types";

const day = 86_400_000;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((s) => Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s, "Choose a valid date.");
export const reportFiltersSchema = z.object({
  from: date, to: date,
  status: z.enum(["all", "new", "open", "pending", "resolved", "closed"]),
  priority: z.enum(["all", "low", "medium", "high", "urgent"]),
  category: z.string().max(100), department: z.string().max(100), team: z.string().max(100),
}).strict().refine((f) => f.from <= f.to, "Start date must not be after end date.").refine((f) => Date.parse(f.to) - Date.parse(f.from) < 366 * day, "Choose a range of up to 366 days.");
export type ReportFilters = z.infer<typeof reportFiltersSchema>;
export function defaultReportFilters(now: number): ReportFilters {
  const to = new Date(now).toISOString().slice(0, 10);
  return { from: new Date(Date.parse(to) - 29 * day).toISOString().slice(0, 10), to, status: "all", priority: "all", category: "all", department: "all", team: "all" };
}
export function filterReportTickets(tickets: Ticket[], filters: ReportFilters): Ticket[] {
  const f = reportFiltersSchema.parse(filters);
  const start = Date.parse(f.from), end = Date.parse(f.to) + day;
  return tickets.filter((t) => t.createdAt >= start && t.createdAt < end &&
    (f.status === "all" || t.status === f.status) && (f.priority === "all" || t.priority === f.priority) &&
    (f.category === "all" || t.category === f.category) && (f.department === "all" || t.department === f.department) && (f.team === "all" || t.team === f.team));
}
const count = z.number().int().min(0).max(1_000_000);
const breakdown = z.array(z.object({ name: z.string().max(100), count }).strict()).max(200);
export const reportMetricsSchema = z.object({
  total: count, active: count, resolved: count, unassigned: count, breached: count, atRisk: count,
  slaCompliance: z.number().min(0).max(100).nullable(), averageResolutionHours: z.number().min(0).max(1_000_000).nullable(),
  byStatus: breakdown, byPriority: breakdown, byCategory: breakdown, byDepartment: breakdown, byTeam: breakdown,
}).strict();
export type ReportMetrics = z.infer<typeof reportMetricsSchema>;
function metrics(tickets: Ticket[], policies: SlaPolicy[], now: number): ReportMetrics {
  const done = tickets.filter((t) => (t.status === "resolved" || t.status === "closed") && t.resolvedAt != null);
  const active = tickets.filter((t) => t.status !== "resolved" && t.status !== "closed");
  const group = (key: "status" | "priority" | "category" | "department" | "team") => {
    const counts = new Map<string, number>();
    for (const t of tickets) counts.set(t[key], (counts.get(t[key]) ?? 0) + 1);
    return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
  };
  return { total: tickets.length, active: active.length, resolved: done.length,
    unassigned: active.filter((t) => !t.assigneeId).length,
    breached: active.filter((t) => slaInfo(t, policies, now).state === "breached").length,
    atRisk: active.filter((t) => slaInfo(t, policies, now).state === "at_risk").length,
    slaCompliance: done.length ? Math.round(done.filter((t) => slaInfo(t, policies, now).state === "met").length / done.length * 100) : null,
    averageResolutionHours: done.length ? done.reduce((s, t) => s + ((t.resolvedAt ?? t.createdAt) - t.createdAt) / 3_600_000, 0) / done.length : null,
    byStatus: group("status"), byPriority: group("priority"), byCategory: group("category"), byDepartment: group("department"), byTeam: group("team") };
}
export const reportInputSchema = z.object({
  filters: reportFiltersSchema, asOf: z.string().datetime(), current: reportMetricsSchema, previous: reportMetricsSchema,
  previousFrom: date, previousTo: date,
  daily: z.array(z.object({ date, created: count }).strict()).max(366),
}).strict().refine((r) => r.current.total > 0, "No tickets match these filters.");
export type ReportInput = z.infer<typeof reportInputSchema>;
export function buildReportInput(tickets: Ticket[], policies: SlaPolicy[], filters: ReportFilters, now: number): ReportInput {
  const f = reportFiltersSchema.parse(filters);
  const length = (Date.parse(f.to) - Date.parse(f.from)) / day + 1;
  const previousFrom = new Date(Date.parse(f.from) - length * day).toISOString().slice(0, 10);
  const previousTo = new Date(Date.parse(f.from) - day).toISOString().slice(0, 10);
  const selected = filterReportTickets(tickets, f);
  return { filters: f, asOf: new Date(now).toISOString(), current: metrics(selected, policies, now),
    previous: metrics(filterReportTickets(tickets, { ...f, from: previousFrom, to: previousTo }), policies, now), previousFrom, previousTo,
    daily: Array.from({ length }, (_, i) => {
      const start = Date.parse(f.from) + i * day;
      return { date: new Date(start).toISOString().slice(0, 10), created: selected.filter((t) => t.createdAt >= start && t.createdAt < start + day).length };
    }) };
}
export const insightSchema = z.object({
  summary: z.string().min(1).max(2000),
  trends: z.array(z.object({ title: z.string().max(160), finding: z.string().max(1000), evidence: z.string().max(600) }).strict()).min(1).max(5),
  actions: z.array(z.object({ priority: z.enum(["high", "medium", "low"]), action: z.string().max(500), rationale: z.string().max(700), owner: z.string().max(120), successMeasure: z.string().max(300) }).strict()).min(1).max(5),
  limitations: z.array(z.string().max(500)).min(1).max(5),
}).strict();
export type ReportInsight = z.infer<typeof insightSchema>;
export function isReportAdmin(roles: { role: string }[]): boolean { return roles.some((r) => r.role === "admin"); }
