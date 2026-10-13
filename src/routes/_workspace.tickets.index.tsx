import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowUpDown, Download, Search, X } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHD, useNow, useVisibleTickets } from "@/lib/hd/store";
import { downloadCsv, PRIORITY_LABEL, slaInfo, STATUS_LABEL, TRANSITIONS } from "@/lib/hd/rules";
import { PageHeader, PriorityBadge, SlaBadge, StatusBadge, UserAvatar } from "@/components/hd/badges";
import type { Priority, Status, Ticket } from "@/lib/hd/types";
import { toast } from "sonner";

type Search = { q?: string; assignee?: string };

export const Route = createFileRoute("/_workspace/tickets/")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    q: typeof s.q === "string" ? s.q : undefined,
    assignee: typeof s.assignee === "string" ? s.assignee : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Tickets — HelpDesk Pro" },
      { name: "description", content: "Search, filter and manage IT support tickets." },
      { property: "og:title", content: "Tickets — HelpDesk Pro" },
      { property: "og:description", content: "Filterable IT ticket queue with SLA status." },
    ],
  }),
  component: TicketList,
});

const PAGE = 12;
type SortKey = "id" | "createdAt" | "priority" | "updatedAt" | "sla";
const prioRank: Record<Priority, number> = { low: 0, medium: 1, high: 2, urgent: 3 };

function TicketList() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { user, state, userById, assign, changeStatus } = useHD();
  const tickets = useVisibleTickets();
  const now = useNow();
  const isStaff = user!.role !== "employee";

  const [q, setQ] = useState(search.q ?? "");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [dept, setDept] = useState("all");
  const [assignee, setAssignee] = useState(search.assignee === "me" ? user!.id : "all");
  const [sla, setSla] = useState("all");
  const [range, setRange] = useState("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "updatedAt", dir: -1 });
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const agents = state.users.filter((u) => u.role !== "employee");

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const rangeMs = range === "all" ? Infinity : Number(range) * 86_400_000;
    const list = tickets.filter((t) => {
      if (term) {
        const req = userById(t.requesterId)?.name ?? "";
        if (!`${t.id} ${t.title} ${req} ${t.category}`.toLowerCase().includes(term)) return false;
      }
      if (status !== "all" && t.status !== status) return false;
      if (priority !== "all" && t.priority !== priority) return false;
      if (dept !== "all" && t.department !== dept) return false;
      if (assignee === "unassigned" ? t.assigneeId : assignee !== "all" && t.assigneeId !== assignee) return false;
      if (sla !== "all" && slaInfo(t, state.sla, now).state !== sla) return false;
      if (now - t.createdAt > rangeMs) return false;
      return true;
    });
    const val = (t: Ticket) =>
      sort.key === "priority" ? prioRank[t.priority] : sort.key === "sla" ? slaInfo(t, state.sla, now).remainingMs : sort.key === "id" ? Number(t.id.slice(3)) : t[sort.key];
    return list.sort((a, b) => (val(a) > val(b) ? 1 : -1) * sort.dir);
  }, [tickets, q, status, priority, dept, assignee, sla, range, sort, now, state.sla, userById]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE));
  const rows = filtered.slice(page * PAGE, page * PAGE + PAGE);
  const toggleSort = (key: SortKey) => setSort((s) => ({ key, dir: s.key === key ? ((s.dir * -1) as 1 | -1) : -1 }));
  const reset = () => { setQ(""); setStatus("all"); setPriority("all"); setDept("all"); setAssignee("all"); setSla("all"); setRange("all"); setPage(0); };

  const exportCsv = () =>
    downloadCsv(`tickets-${format(now, "yyyy-MM-dd")}.csv`, filtered.map((t) => ({
      ID: t.id, Title: t.title, Status: STATUS_LABEL[t.status], Priority: PRIORITY_LABEL[t.priority], Category: `${t.category} / ${t.subcategory}`,
      Department: t.department, Requester: userById(t.requesterId)?.name ?? "", Assignee: userById(t.assigneeId)?.name ?? "Unassigned",
      Created: format(t.createdAt, "yyyy-MM-dd HH:mm"), SLA: slaInfo(t, state.sla, now).state,
    })));

  const bulkAssign = (id: string) => { selected.forEach((t) => assign(t, id === "none" ? null : id)); toast.success(`Updated ${selected.size} tickets`); setSelected(new Set()); };
  const bulkStatus = (to: Status) => {
    let ok = 0, skipped = 0;
    selected.forEach((id) => {
      const t = state.tickets.find((x) => x.id === id)!;
      if (to === "resolved" || !TRANSITIONS[t.status].includes(to)) skipped++;
      else if (changeStatus(id, to)) ok++;
    });
    toast[skipped ? "warning" : "success"](`${ok} updated${skipped ? `, ${skipped} skipped (invalid transition)` : ""}`);
    setSelected(new Set());
  };

  const F = ({ value, onChange, placeholder, items }: { value: string; onChange: (v: string) => void; placeholder: string; items: [string, string][] }) => (
    <Select value={value} onValueChange={(v) => { onChange(v); setPage(0); }}>
      <SelectTrigger className="h-9 w-full sm:w-[150px]"><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}</SelectItem>
        {items.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}
      </SelectContent>
    </Select>
  );

  const SortHead = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={`px-3 py-2.5 font-medium ${className ?? ""}`}>
      <button onClick={() => toggleSort(k)} className="inline-flex items-center gap-1 hover:text-foreground">{children}<ArrowUpDown className="h-3 w-3" /></button>
    </th>
  );

  return (
    <div>
      <PageHeader
        title={isStaff ? "All tickets" : "My tickets"}
        description={`${filtered.length} of ${tickets.length} tickets`}
        actions={<><Button variant="outline" onClick={exportCsv}><Download className="h-4 w-4" />Export CSV</Button><Button asChild><Link to="/tickets/new">New ticket</Link></Button></>}
      />
      <div className="rounded-lg border bg-card">
        <div className="flex flex-col gap-2 border-b p-3 lg:flex-row lg:flex-wrap lg:items-center">
          <div className="relative flex-1 lg:min-w-[240px]">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder="Search ID, subject, requester…" className="h-9 pl-8" />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            <F value={status} onChange={setStatus} placeholder="All statuses" items={Object.entries(STATUS_LABEL)} />
            <F value={priority} onChange={setPriority} placeholder="All priorities" items={Object.entries(PRIORITY_LABEL)} />
            {isStaff && <F value={dept} onChange={setDept} placeholder="All departments" items={state.departments.map((d) => [d, d])} />}
            {isStaff && <F value={assignee} onChange={setAssignee} placeholder="Any assignee" items={[[user!.id, "Assigned to me"], ["unassigned", "Unassigned"], ...agents.filter((a) => a.id !== user!.id).map((a) => [a.id, a.name] as [string, string])]} />}
            <F value={sla} onChange={setSla} placeholder="Any SLA" items={[["on_track", "On track"], ["at_risk", "At risk"], ["breached", "Breached"], ["met", "Met"]]} />
            <F value={range} onChange={setRange} placeholder="All time" items={[["1", "Last 24h"], ["7", "Last 7 days"], ["30", "Last 30 days"]]} />
            <Button variant="ghost" size="sm" onClick={reset}><X className="h-4 w-4" />Clear</Button>
          </div>
        </div>

        {isStaff && selected.size > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b bg-accent/50 px-3 py-2 text-sm">
            <span className="font-medium">{selected.size} selected</span>
            <Select onValueChange={bulkAssign}><SelectTrigger className="h-8 w-[160px]"><SelectValue placeholder="Assign to…" /></SelectTrigger>
              <SelectContent><SelectItem value="none">Unassign</SelectItem>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>
            <Select onValueChange={(v) => bulkStatus(v as Status)}><SelectTrigger className="h-8 w-[160px]"><SelectValue placeholder="Set status…" /></SelectTrigger>
              <SelectContent>{(["open", "pending", "closed"] as Status[]).map((s) => <SelectItem key={s} value={s}>{STATUS_LABEL[s]}</SelectItem>)}</SelectContent></Select>
            <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>Clear selection</Button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
              <tr>
                {isStaff && <th className="w-10 px-3"><Checkbox checked={rows.length > 0 && rows.every((r) => selected.has(r.id))} onCheckedChange={(c) => setSelected(c ? new Set(rows.map((r) => r.id)) : new Set())} aria-label="Select page" /></th>}
                <SortHead k="id">ID</SortHead>
                <th className="px-3 py-2.5 font-medium">Subject</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <SortHead k="priority">Priority</SortHead>
                {isStaff && <th className="px-3 py-2.5 font-medium">Requester</th>}
                <th className="px-3 py-2.5 font-medium">Assignee</th>
                <SortHead k="sla">SLA</SortHead>
                <SortHead k="updatedAt">Updated</SortHead>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.length === 0 && <tr><td colSpan={9} className="px-3 py-12 text-center text-muted-foreground">No tickets match your filters.</td></tr>}
              {rows.map((t) => {
                const a = userById(t.assigneeId);
                return (
                  <tr key={t.id} className="cursor-pointer hover:bg-muted/40" onClick={() => navigate({ to: "/tickets/$ticketId", params: { ticketId: t.id } })}>
                    {isStaff && <td className="px-3" onClick={(e) => e.stopPropagation()}><Checkbox checked={selected.has(t.id)} onCheckedChange={(c) => setSelected((s) => { const n = new Set(s); c ? n.add(t.id) : n.delete(t.id); return n; })} aria-label={`Select ${t.id}`} /></td>}
                    <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{t.id}</td>
                    <td className="max-w-[320px] px-3 py-3"><p className="truncate font-medium">{t.title}</p><p className="truncate text-xs text-muted-foreground">{t.category} · {t.subcategory}</p></td>
                    <td className="px-3 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-3 py-3"><PriorityBadge priority={t.priority} /></td>
                    {isStaff && <td className="px-3 py-3"><p>{userById(t.requesterId)?.name}</p><p className="text-xs text-muted-foreground">{t.department}</p></td>}
                    <td className="px-3 py-3">{a ? <span className="flex items-center gap-2"><UserAvatar name={a.name} className="h-6 w-6 text-[10px]" />{a.name}</span> : <span className="text-muted-foreground">Unassigned</span>}</td>
                    <td className="px-3 py-3"><SlaBadge ticket={t} policies={state.sla} now={now} /></td>
                    <td className="px-3 py-3 text-xs text-muted-foreground">{format(t.updatedAt, "MMM d, HH:mm")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t px-3 py-2.5 text-sm text-muted-foreground">
          <span>Page {page + 1} of {pages}</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
