import { useHD, useNow } from "./store";
import { slaInfo, STATUS_LABEL } from "./rules";

export const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--muted-foreground)"];

export function useKpis() {
  const { state } = useHD();
  const now = useNow();
  const t = state.tickets;
  const done = t.filter((x) => x.resolvedAt);
  const avgRes = done.length ? done.reduce((s, x) => s + (x.resolvedAt! - x.createdAt), 0) / done.length : 0;
  const fcr = done.length ? Math.round((done.filter((x) => x.comments.filter((c) => !c.internal).length <= 1).length / done.length) * 100) : 0;
  const slaMet = done.filter((x) => slaInfo(x, state.sla, now).state === "met").length;
  const compliance = done.length ? Math.round((slaMet / done.length) * 100) : 100;
  const byStatus = (["new", "open", "pending", "resolved", "closed"] as const).map((s) => ({ name: STATUS_LABEL[s], value: t.filter((x) => x.status === s).length }));
  const byCategory = state.categories.map((c) => ({ name: c.name, value: t.filter((x) => x.category === c.name).length }));
  const byPriority = (["low", "medium", "high", "urgent"] as const).map((p) => ({ name: p[0].toUpperCase() + p.slice(1), value: t.filter((x) => x.priority === p).length }));
  const byDepartment = state.departments.map((d) => ({ name: d, value: t.filter((x) => x.department === d).length })).filter((d) => d.value > 0);
  const days = Array.from({ length: 10 }, (_, i) => {
    const start = new Date(now - (9 - i) * 86_400_000).setHours(0, 0, 0, 0);
    const end = start + 86_400_000;
    return {
      name: new Date(start).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      created: t.filter((x) => x.createdAt >= start && x.createdAt < end).length,
      resolved: t.filter((x) => x.resolvedAt && x.resolvedAt >= start && x.resolvedAt < end).length,
    };
  });
  return { now, total: t.length, avgRes, fcr, compliance, byStatus, byCategory, byPriority, byDepartment, days };
}
