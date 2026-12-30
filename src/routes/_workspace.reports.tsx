import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Download, Gauge, Inbox, Timer } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, NoAccess, StatCard } from "@/components/hd/badges";
import { Button } from "@/components/ui/button";
import { ReportInsights } from "@/components/hd/report-insights";
import { useHD } from "@/lib/hd/store";
import { useKpis, CHART_COLORS } from "@/lib/hd/kpis";
import { downloadCsv, formatDuration, PRIORITY_LABEL, slaInfo, STATUS_LABEL } from "@/lib/hd/rules";

export const Route = createFileRoute("/_workspace/reports")({
  head: () => ({ meta: [{ title: "Reports — HelpDesk Pro" }, { name: "description", content: "Ticket volume, SLA compliance and agent performance reports." }, { property: "og:title", content: "Reports — HelpDesk Pro" }, { property: "og:description", content: "Ticket volume, SLA and agent performance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Chart({ title, children }: { title: string; children: React.ReactElement }) {
  return (
    <section className="rounded-lg border bg-card p-4">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      <div className="h-64"><ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer></div>
    </section>
  );
}

function Page() {
  const { user, state, userById } = useHD();
  const k = useKpis();
  if (user?.role === "employee") return <NoAccess />;

  const agents = state.users.filter((u) => u.role !== "employee").map((a) => {
    const mine = state.tickets.filter((t) => t.assigneeId === a.id);
    const done = mine.filter((t) => t.resolvedAt);
    const avg = done.length ? done.reduce((s, t) => s + (t.resolvedAt! - t.createdAt), 0) / done.length : 0;
    const met = done.filter((t) => slaInfo(t, state.sla, k.now).state === "met").length;
    return { name: a.name, assigned: mine.length, open: mine.length - done.length, resolved: done.length, avg, sla: done.length ? Math.round((met / done.length) * 100) : 100 };
  }).filter((a) => a.assigned > 0);

  const exportTickets = () => downloadCsv("tickets-report.csv", state.tickets.map((t) => ({
    ID: t.id, Title: t.title, Status: STATUS_LABEL[t.status], Priority: PRIORITY_LABEL[t.priority], Category: t.category, Subcategory: t.subcategory, Department: t.department, Team: t.team,
    Requester: userById(t.requesterId)?.name ?? "", Assignee: userById(t.assigneeId)?.name ?? "", Created: new Date(t.createdAt).toISOString(),
    Resolved: t.resolvedAt ? new Date(t.resolvedAt).toISOString() : "", SLA: slaInfo(t, state.sla, k.now).state,
  })));
  const exportAgents = () => downloadCsv("agent-performance.csv", agents.map((a) => ({ Agent: a.name, Assigned: a.assigned, Open: a.open, Resolved: a.resolved, "Avg resolution (h)": (a.avg / 3_600_000).toFixed(1), "SLA met %": a.sla })));

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" description="Service desk performance across all tickets."
        actions={<><Button variant="outline" size="sm" onClick={exportTickets}><Download className="mr-1 h-4 w-4" />Tickets CSV</Button><Button variant="outline" size="sm" onClick={exportAgents}><Download className="mr-1 h-4 w-4" />Agents CSV</Button></>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total tickets" value={k.total} icon={Inbox} />
        <StatCard label="Avg resolution" value={k.avgRes ? formatDuration(k.avgRes) : "—"} icon={Timer} tone="info" />
        <StatCard label="SLA compliance" value={`${k.compliance}%`} icon={Gauge} tone={k.compliance >= 90 ? "success" : "warning"} />
        <StatCard label="First contact res." value={`${k.fcr}%`} icon={CheckCircle2} tone="success" />
      </div>
      <ReportInsights />
      <div className="grid gap-4 lg:grid-cols-2">
        <Chart title="Created vs resolved (10 days)">
          <LineChart data={k.days}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Legend /><Line dataKey="created" stroke="var(--chart-1)" strokeWidth={2} /><Line dataKey="resolved" stroke="var(--chart-2)" strokeWidth={2} /></LineChart>
        </Chart>
        <Chart title="By status">
          <PieChart><Pie data={k.byStatus} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90}>{k.byStatus.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart>
        </Chart>
        <Chart title="By category">
          <BarChart data={k.byCategory}><XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} fontSize={11} /><Tooltip /><Bar dataKey="value" fill="var(--chart-1)" radius={[4, 4, 0, 0]} /></BarChart>
        </Chart>
        <Chart title="By department">
          <BarChart data={k.byDepartment} layout="vertical"><XAxis type="number" allowDecimals={false} fontSize={11} /><YAxis type="category" dataKey="name" width={100} fontSize={11} /><Tooltip /><Bar dataKey="value" fill="var(--chart-3)" radius={[0, 4, 4, 0]} /></BarChart>
        </Chart>
      </div>
      <section className="overflow-x-auto rounded-lg border bg-card">
        <h2 className="border-b px-4 py-3 text-sm font-semibold">Agent performance</h2>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr>{["Agent", "Assigned", "Open", "Resolved", "Avg resolution", "SLA met"].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y">{agents.map((a) => <tr key={a.name}><td className="px-4 py-2 font-medium">{a.name}</td><td className="px-4 py-2 tabular-nums">{a.assigned}</td><td className="px-4 py-2 tabular-nums">{a.open}</td><td className="px-4 py-2 tabular-nums">{a.resolved}</td><td className="px-4 py-2">{a.avg ? formatDuration(a.avg) : "—"}</td><td className="px-4 py-2 tabular-nums">{a.sla}%</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  );
}
