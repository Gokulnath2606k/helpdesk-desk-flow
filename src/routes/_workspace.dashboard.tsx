import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Clock, Inbox, MessageSquare, Plus, Timer, TrendingUp, Activity, Megaphone, Gauge, Zap, ArrowRight } from "lucide-react";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useHD, useNow, useVisibleTickets } from "@/lib/hd/store";
import { slaInfo, STATUS_LABEL, formatDuration } from "@/lib/hd/rules";
import { PageHeader, PriorityBadge, SlaBadge, StatCard, StatusBadge } from "@/components/hd/badges";
import type { Ticket } from "@/lib/hd/types";
import { useState } from "react";

export const Route = createFileRoute("/_workspace/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — HelpDesk Pro" },
      { name: "description", content: "Your role-specific overview of IT tickets, SLAs and activity." },
      { property: "og:title", content: "Dashboard — HelpDesk Pro" },
      { property: "og:description", content: "Role-specific IT service desk overview." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { user } = useHD();
  if (user?.role === "employee") return <EmployeeDash />;
  if (user?.role === "agent") return <AgentDash />;
  return <AdminDash />;
}

function TicketRow({ t, now }: { t: Ticket; now: number }) {
  const { state } = useHD();
  return (
    <Link to="/tickets/$ticketId" params={{ ticketId: t.id }} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
      <span className="w-16 shrink-0 font-mono text-xs text-muted-foreground">{t.id}</span>
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{t.title}</span>
      <span className="hidden sm:block"><PriorityBadge priority={t.priority} /></span>
      <StatusBadge status={t.status} />
      <span className="hidden md:block"><SlaBadge ticket={t} policies={state.sla} now={now} /></span>
    </Link>
  );
}

function Panel({ title, action, children, icon: Icon }: { title: string; action?: React.ReactNode; children: React.ReactNode; icon?: typeof Inbox }) {
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold">{Icon && <Icon className="h-4 w-4 text-muted-foreground" />}{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const Empty = ({ text }: { text: string }) => <p className="px-4 py-8 text-center text-sm text-muted-foreground">{text}</p>;

function EmployeeDash() {
  const { user, state } = useHD();
  const tickets = useVisibleTickets();
  const now = useNow();
  const [q, setQ] = useState("");
  const active = tickets.filter((t) => ["new", "open", "pending"].includes(t.status));
  const awaiting = tickets.filter((t) => t.status === "pending");
  const resolved = tickets.filter((t) => t.status === "resolved" || t.status === "closed");
  const activity = tickets.flatMap((t) => t.history.map((h) => ({ ...h, ticket: t }))).sort((a, b) => b.at - a.at).slice(0, 6);
  const suggestions = q.length > 2 ? state.articles.filter((a) => (a.title + a.summary).toLowerCase().includes(q.toLowerCase())).slice(0, 3) : [];

  return (
    <div>
      <PageHeader title={`Good to see you, ${user!.name.split(" ")[0]}`} description="Track your IT requests and get help fast." actions={<Button asChild><Link to="/tickets/new"><Plus className="h-4 w-4" />Submit a ticket</Link></Button>} />
      {state.settings.announcement && (
        <div className="mb-6 flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
          <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-warning-foreground" />
          <div><p className="font-medium">System status</p><p className="text-muted-foreground">{state.settings.announcement}</p></div>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active tickets" value={active.length} icon={Inbox} />
        <StatCard label="Awaiting your reply" value={awaiting.length} icon={MessageSquare} tone="warning" hint="Support needs info from you" />
        <StatCard label="Resolved" value={resolved.length} icon={CheckCircle2} tone="success" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Panel title="My active tickets" icon={Inbox} action={<Link to="/tickets" className="text-xs text-primary hover:underline">View all</Link>}>
            <div className="divide-y">{active.length ? active.slice(0, 6).map((t) => <TicketRow key={t.id} t={t} now={now} />) : <Empty text="No active tickets. Nice!" />}</div>
          </Panel>
          <Panel title="Recent activity" icon={Activity}>
            <ul className="divide-y">
              {activity.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="font-mono text-xs text-muted-foreground">{a.ticket.id}</span>
                  <span className="flex-1 truncate">{a.action}</span>
                  <span className="text-xs text-muted-foreground">{formatDistanceToNow(a.at, { addSuffix: true })}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
        <Panel title="Quick help" icon={Zap}>
          <div className="space-y-3 p-4">
            <p className="text-sm text-muted-foreground">Describe your issue — we'll suggest fixes before you submit.</p>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. VPN keeps dropping" />
            {suggestions.map((a) => (
              <Link key={a.id} to="/kb/$articleId" params={{ articleId: a.id }} className="block rounded-md border p-3 hover:border-primary/40">
                <p className="text-sm font-medium">{a.title}</p>
                <p className="text-xs text-muted-foreground">{a.summary}</p>
              </Link>
            ))}
            <Button variant="outline" className="w-full" asChild>
              <Link to="/tickets/new" search={{ title: q } as never}>Still need help? Create ticket <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function AgentDash() {
  const { user, state, assign } = useHD();
  const now = useNow();
  const mine = state.tickets.filter((t) => t.assigneeId === user!.id && !["resolved", "closed"].includes(t.status));
  const unassigned = state.tickets.filter((t) => !t.assigneeId && t.status === "new");
  const atRisk = state.tickets.filter((t) => !["resolved", "closed"].includes(t.status) && ["at_risk", "breached"].includes(slaInfo(t, state.sla, now).state));
  const hot = state.tickets.filter((t) => ["high", "urgent"].includes(t.priority) && !["resolved", "closed"].includes(t.status));
  const startOfDay = new Date(now).setHours(0, 0, 0, 0);
  const solvedToday = state.tickets.filter((t) => t.assigneeId === user!.id && t.resolvedAt && t.resolvedAt >= startOfDay).length;

  return (
    <div>
      <PageHeader title="Agent workspace" description={`${user!.team} · ${mine.length} open assignments`} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Assigned to me" value={mine.length} icon={Inbox} />
        <StatCard label="Unassigned queue" value={unassigned.length} icon={Clock} tone="info" />
        <StatCard label="SLA at risk / breached" value={atRisk.length} icon={AlertTriangle} tone="destructive" />
        <StatCard label="Solved today" value={solvedToday} icon={CheckCircle2} tone="success" />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="My assigned tickets" icon={Inbox} action={<Link to="/tickets" search={{ assignee: "me" } as never} className="text-xs text-primary hover:underline">View all</Link>}>
          <div className="divide-y">{mine.length ? mine.slice(0, 7).map((t) => <TicketRow key={t.id} t={t} now={now} />) : <Empty text="No assigned tickets." />}</div>
        </Panel>
        <Panel title="Team unassigned queue" icon={Clock}>
          <div className="divide-y">
            {unassigned.length === 0 && <Empty text="Queue is empty." />}
            {unassigned.slice(0, 7).map((t) => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-3">
                <Link to="/tickets/$ticketId" params={{ ticketId: t.id }} className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{t.title}</p>
                  <p className="font-mono text-xs text-muted-foreground">{t.id} · {t.team}</p>
                </Link>
                <PriorityBadge priority={t.priority} />
                <Button size="sm" variant="outline" onClick={() => assign(t.id, user!.id)}>Claim</Button>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="SLA breaching soon" icon={Timer}>
          <div className="divide-y">{atRisk.length ? atRisk.sort((a, b) => slaInfo(a, state.sla, now).remainingMs - slaInfo(b, state.sla, now).remainingMs).slice(0, 7).map((t) => <TicketRow key={t.id} t={t} now={now} />) : <Empty text="All tickets within SLA." />}</div>
        </Panel>
        <Panel title="High & urgent priority" icon={AlertTriangle}>
          <div className="divide-y">{hot.length ? hot.slice(0, 7).map((t) => <TicketRow key={t.id} t={t} now={now} />) : <Empty text="Nothing urgent." />}</div>
        </Panel>
      </div>
    </div>
  );
}

const CHART_COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--muted-foreground)"];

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
  return { now, total: t.length, avgRes, fcr, compliance, byStatus, byCategory };
}

function AdminDash() {
  const { state, userById } = useHD();
  const k = useKpis();
  const agents = state.users.filter((u) => u.role === "agent");
  return (
    <div>
      <PageHeader title="Executive overview" description="System-wide service desk performance." actions={<Button variant="outline" asChild><Link to="/reports">Open reports</Link></Button>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total volume" value={k.total} icon={TrendingUp} hint="All tickets in system" />
        <StatCard label="Avg resolution time" value={formatDuration(k.avgRes)} icon={Timer} tone="info" />
        <StatCard label="First contact resolution" value={`${k.fcr}%`} icon={Zap} tone="success" />
        <StatCard label="SLA compliance" value={`${k.compliance}%`} icon={Gauge} tone={k.compliance >= 80 ? "success" : "warning"} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel title="Tickets by status">
          <div className="h-64 p-4">
            <ResponsiveContainer>
              <BarChart data={k.byStatus}>
                <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip cursor={{ fill: "var(--muted)" }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} fill="var(--chart-1)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Tickets by category">
          <div className="flex h-64 items-center gap-4 p-4">
            <ResponsiveContainer width="55%">
              <PieChart>
                <Pie data={k.byCategory} dataKey="value" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {k.byCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <ul className="flex-1 space-y-1.5 text-sm">
              {k.byCategory.map((c, i) => (
                <li key={c.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} /><span className="flex-1">{c.name}</span><span className="tabular-nums text-muted-foreground">{c.value}</span></li>
              ))}
            </ul>
          </div>
        </Panel>
        <Panel title="Team workload">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr><th className="px-4 py-2 font-medium">Agent</th><th className="px-4 py-2 font-medium">Team</th><th className="px-4 py-2 text-right font-medium">Open</th><th className="px-4 py-2 text-right font-medium">Resolved</th></tr></thead>
            <tbody className="divide-y">
              {agents.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 font-medium">{a.name}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{a.team}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{state.tickets.filter((t) => t.assigneeId === a.id && !["resolved", "closed"].includes(t.status)).length}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{state.tickets.filter((t) => t.assigneeId === a.id && t.resolvedAt).length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title="Recent audit activity" action={<Link to="/admin/audit" className="text-xs text-primary hover:underline">Full log</Link>}>
          <ul className="divide-y">
            {state.audit.slice(0, 7).map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="font-medium">{userById(a.actorId)?.name ?? "System"}</span>
                <span className="flex-1 truncate text-muted-foreground">{a.action} · <span className="font-mono text-xs">{a.target}</span></span>
                <span className="text-xs text-muted-foreground">{formatDistanceToNow(a.at, { addSuffix: true })}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
