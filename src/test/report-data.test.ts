import { describe, expect, it } from "vitest";
import { buildReportInput, filterReportTickets, isReportAdmin, reportFiltersSchema, reportInputSchema, type ReportFilters } from "@/lib/hd/report-data";
import { createSeed } from "@/lib/hd/seed";
import { DEFAULT_SLA } from "@/lib/hd/rules";
const base = createSeed(Date.parse("2026-10-14T12:00:00Z")).tickets[0];
const filters: ReportFilters = { from: "2026-10-01", to: "2026-10-02", status: "all", priority: "all", category: "all", department: "all", team: "all" };
const ticket = (at: string) => ({ ...base, createdAt: Date.parse(at), resolvedAt: undefined, status: "open" as const });
describe("AI report date range", () => {
  it("includes both dates in UTC and excludes next day", () => {
    const rows = [ticket("2026-10-01T00:00:00Z"), ticket("2026-10-02T23:59:59Z"), ticket("2026-10-03T00:00:00Z")];
    expect(filterReportTickets(rows, filters)).toHaveLength(2);
  });
  it("rejects reversed dates", () => expect(reportFiltersSchema.safeParse({ ...filters, from: "2026-10-03" }).success).toBe(false));
  it("rejects nonexistent dates", () => expect(reportFiltersSchema.safeParse({ ...filters, from: "2026-02-30" }).success).toBe(false));
  it("combines status, priority, category, department, team filters", () => {
    const good = { ...ticket("2026-10-01"), priority: "urgent" as const, category: "Security", department: "IT", team: "Security Operations" };
    const f = { ...filters, status: "open" as const, priority: "urgent" as const, category: "Security", department: "IT", team: "Security Operations" };
    expect(filterReportTickets([good, { ...good, status: "pending" }, { ...good, priority: "low" }, { ...good, category: "Email" }, { ...good, department: "Sales" }, { ...good, team: "Infrastructure" }], f)).toEqual([good]);
  });
  it("uses the previous equal-length creation cohort", () => {
    const r = buildReportInput([ticket("2026-09-29"), ticket("2026-09-30"), ticket("2026-10-01")], DEFAULT_SLA, filters, Date.parse("2026-10-14"));
    expect([r.previousFrom, r.previousTo, r.previous.total, r.current.total]).toEqual(["2026-09-29", "2026-09-30", 2, 1]);
  });
  it("sends aggregates without ticket content or identities", () => {
    const r = buildReportInput([{ ...ticket("2026-10-01"), title: "PRIVATE TITLE", description: "PRIVATE DESCRIPTION", requesterId: "PRIVATE REQUESTER" }], DEFAULT_SLA, filters, Date.parse("2026-10-14"));
    expect(JSON.stringify(r)).not.toMatch(/PRIVATE/);
    expect(r.current.averageResolutionHours).toBeNull();
    expect(r.current.slaCompliance).toBeNull();
  });
  it("rejects empty report generation", () => expect(reportInputSchema.safeParse(buildReportInput([], DEFAULT_SLA, filters, Date.parse("2026-10-14"))).success).toBe(false));
});
describe("AI report administrator access", () => {
  it("allows verified administrators", () => expect(isReportAdmin([{ role: "admin" }])).toBe(true));
  it("denies agents", () => expect(isReportAdmin([{ role: "agent" }])).toBe(false));
  it("denies employees", () => expect(isReportAdmin([{ role: "employee" }])).toBe(false));
  it("denies accounts with no role", () => expect(isReportAdmin([])).toBe(false));
});
