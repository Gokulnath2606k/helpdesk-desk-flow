import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Lock, MessageSquare, Paperclip, Send, CheckCircle2, History, UserPlus } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useHD, useNow } from "@/lib/hd/store";
import { allowedTransitions, canViewTicket, formatDuration, PRIORITY_LABEL, slaInfo, STATUS_LABEL } from "@/lib/hd/rules";
import { PriorityBadge, SlaBadge, StatusBadge, UserAvatar } from "@/components/hd/badges";
import type { Priority, Status } from "@/lib/hd/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_workspace/tickets/$ticketId")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.ticketId} — HelpDesk Pro` },
      { name: "description", content: `Details, conversation and history for ticket ${params.ticketId}.` },
      { property: "og:title", content: `${params.ticketId} — HelpDesk Pro` },
      { property: "og:description", content: "IT support ticket details." },
    ],
  }),
  component: TicketDetail,
});

const RESOLUTION_CATS = ["Configuration change", "Hardware replaced", "Software reinstalled", "User education", "Access granted", "Workaround provided", "Duplicate", "Not reproducible"];
const TRANSITION_LABEL: Partial<Record<Status, string>> = { open: "Open", pending: "Set Pending", resolved: "Resolve", closed: "Close" };

function TicketDetail() {
  const { ticketId } = Route.useParams();
  const { state, user, userById, addComment, changeStatus, assign, setPriority, addAttachment } = useHD();
  const now = useNow(15_000);
  const ticket = state.tickets.find((t) => t.id === ticketId);
  const [tab, setTab] = useState("public");
  const [reply, setReply] = useState("");
  const [resolveOpen, setResolveOpen] = useState(false);
  const [resCat, setResCat] = useState("");
  const [resNote, setResNote] = useState("");

  if (!ticket || !canViewTicket(ticket, user!.id, user!.role)) {
    return (
      <div className="rounded-lg border border-dashed p-12 text-center">
        <h2 className="text-lg font-semibold">Ticket not found</h2>
        <p className="mt-1 text-sm text-muted-foreground">It doesn't exist or you don't have access to it.</p>
        <Button asChild variant="outline" className="mt-4"><Link to="/tickets">Back to tickets</Link></Button>
      </div>
    );
  }

  const isStaff = user!.role !== "employee";
  const requester = userById(ticket.requesterId)!;
  const assignee = userById(ticket.assigneeId);
  const sla = slaInfo(ticket, state.sla, now);
  const policy = state.sla.find((p) => p.priority === ticket.priority)!;
  const transitions = allowedTransitions(ticket, user!.role, now, state.settings.reopenWindowDays);
  const isReopen = ticket.status === "resolved";
  const comments = ticket.comments.filter((c) => (tab === "internal" ? c.internal : !c.internal));
  const agents = state.users.filter((u) => u.role !== "employee" && u.active);
  const locked = ticket.status === "closed";

  const send = () => {
    if (!reply.trim()) return toast.error("Message cannot be empty");
    addComment(ticket.id, reply.trim(), tab === "internal");
    setReply("");
    toast.success(tab === "internal" ? "Internal note added" : "Reply sent");
  };

  const go = (to: Status) => {
    if (to === "resolved") return setResolveOpen(true);
    if (changeStatus(ticket.id, to)) toast.success(isReopen && to === "open" ? "Ticket reopened" : `Status set to ${STATUS_LABEL[to]}`);
    else toast.error("That status change isn't allowed");
  };

  const confirmResolve = () => {
    if (!resCat || resNote.trim().length < 10) return toast.error("Choose a resolution category and write a note (10+ chars).");
    changeStatus(ticket.id, "resolved", { category: resCat, note: resNote.trim() });
    setResolveOpen(false);
    setResNote("");
    toast.success("Ticket resolved");
  };

  return (
    <div>
      <Link to="/tickets" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Back to tickets</Link>

      <div className="rounded-lg border bg-card p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-muted-foreground">{ticket.id}</span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <SlaBadge ticket={ticket} policies={state.sla} now={now} />
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight sm:text-2xl">{ticket.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Opened by {requester.name} {formatDistanceToNow(ticket.createdAt, { addSuffix: true })} · {ticket.category} / {ticket.subcategory}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isStaff && !ticket.assigneeId && !locked && <Button variant="outline" onClick={() => { assign(ticket.id, user!.id); toast.success("Ticket claimed"); }}><UserPlus className="h-4 w-4" />Claim</Button>}
            {transitions.map((to) => (
              <Button key={to} variant={to === "resolved" ? "default" : "outline"} onClick={() => go(to)}>
                {to === "resolved" && <CheckCircle2 className="h-4 w-4" />}
                {isReopen && to === "open" ? "Reopen" : TRANSITION_LABEL[to]}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="rounded-lg border bg-card p-5">
            <h2 className="text-sm font-semibold">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{ticket.description}</p>
            {ticket.attachments.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {ticket.attachments.map((a, i) => <span key={i} className="inline-flex items-center gap-1.5 rounded-md border bg-muted/50 px-2.5 py-1 text-xs"><Paperclip className="h-3 w-3" />{a.name} <span className="text-muted-foreground">{(a.size / 1024).toFixed(0)} KB</span></span>)}
              </div>
            )}
          </section>

          {ticket.resolutionNote && (
            <section className="rounded-lg border border-success/30 bg-success/5 p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-success"><CheckCircle2 className="h-4 w-4" />Resolution · {ticket.resolutionCategory}</h2>
              <p className="mt-2 text-sm">{ticket.resolutionNote}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                Resolved {ticket.resolvedAt && format(ticket.resolvedAt, "PPp")}{ticket.closedAt && ` · Closed ${format(ticket.closedAt, "PPp")}`}
              </p>
            </section>
          )}

          <section className="rounded-lg border bg-card">
            <Tabs value={tab} onValueChange={setTab}>
              <div className="flex items-center justify-between border-b px-4 pt-3">
                <TabsList className="mb-3">
                  <TabsTrigger value="public"><MessageSquare className="h-4 w-4" />Conversation ({ticket.comments.filter((c) => !c.internal).length})</TabsTrigger>
                  {isStaff && <TabsTrigger value="internal"><Lock className="h-4 w-4" />Internal notes ({ticket.comments.filter((c) => c.internal).length})</TabsTrigger>}
                </TabsList>
              </div>
              <TabsContent value={tab} className="m-0">
                <ul className="space-y-4 p-4">
                  {comments.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">No messages yet.</li>}
                  {comments.map((c) => {
                    const a = userById(c.authorId);
                    return (
                      <li key={c.id} className="flex gap-3">
                        <UserAvatar name={a?.name} />
                        <div className={cn("min-w-0 flex-1 rounded-lg border p-3", c.internal ? "border-warning/40 bg-warning/10" : "bg-muted/30")}>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-foreground">{a?.name}</span>
                            {a?.role !== "employee" && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-primary">Support</span>}
                            {c.internal && <span className="inline-flex items-center gap-1 text-warning-foreground"><Lock className="h-3 w-3" />Internal</span>}
                            <span className="text-muted-foreground">{formatDistanceToNow(c.createdAt, { addSuffix: true })}</span>
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-sm">{c.body}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {!locked ? (
                  <div className="border-t p-4">
                    <Textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={tab === "internal" ? "Internal note — only visible to support staff" : isStaff ? "Reply to the requester…" : "Add a comment or answer support's question…"} className={cn(tab === "internal" && "border-warning/50 bg-warning/5")} />
                    <div className="mt-2 flex items-center justify-between">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                        <Paperclip className="h-4 w-4" />Attach file
                        <input type="file" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) { addAttachment(ticket.id, { name: f.name, size: f.size }); toast.success(`${f.name} attached`); } e.target.value = ""; }} />
                      </label>
                      <Button size="sm" onClick={send}><Send className="h-4 w-4" />{tab === "internal" ? "Add note" : "Send reply"}</Button>
                    </div>
                  </div>
                ) : <p className="border-t p-4 text-center text-sm text-muted-foreground">This ticket is closed. Create a new ticket for further help.</p>}
              </TabsContent>
            </Tabs>
          </section>

          <section className="rounded-lg border bg-card p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><History className="h-4 w-4 text-muted-foreground" />Activity timeline</h2>
            <ol className="mt-4 space-y-4 border-l pl-5">
              {[...ticket.history].reverse().map((h) => (
                <li key={h.id} className="relative">
                  <span className="absolute -left-[25px] top-1 h-2.5 w-2.5 rounded-full border-2 border-card bg-primary" />
                  <p className="text-sm">{h.action}</p>
                  <p className="text-xs text-muted-foreground">{userById(h.actorId)?.name ?? "System"} · {format(h.at, "PPp")}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Requester</h3>
            <div className="mt-3 flex items-center gap-3">
              <UserAvatar name={requester.name} className="h-10 w-10" />
              <div className="min-w-0"><p className="font-medium">{requester.name}</p><p className="truncate text-xs text-muted-foreground">{requester.email}</p></div>
            </div>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Title</dt><dd>{requester.title}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Department</dt><dd>{ticket.department}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Impact</dt><dd className="capitalize">{ticket.impact}</dd></div>
            </dl>
          </div>

          <div className="space-y-3 rounded-lg border bg-card p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Properties</h3>
            <div className="space-y-1.5">
              <Label className="text-xs">Assignee</Label>
              {isStaff && !locked ? (
                <Select value={ticket.assigneeId ?? "none"} onValueChange={(v) => { assign(ticket.id, v === "none" ? null : v); toast.success("Assignment updated"); }}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="none">Unassigned</SelectItem>{agents.map((a) => <SelectItem key={a.id} value={a.id}>{a.name}{a.team ? ` · ${a.team}` : ""}</SelectItem>)}</SelectContent>
                </Select>
              ) : <p className="text-sm">{assignee?.name ?? "Awaiting assignment"}</p>}
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Priority</Label>
              {isStaff && !locked ? (
                <Select value={ticket.priority} onValueChange={(v) => { setPriority(ticket.id, v as Priority); toast.success("Priority updated"); }}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(PRIORITY_LABEL).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              ) : <PriorityBadge priority={ticket.priority} />}
            </div>
            <dl className="space-y-1.5 border-t pt-3 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">Team</dt><dd>{ticket.team}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Created</dt><dd>{format(ticket.createdAt, "MMM d, HH:mm")}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Updated</dt><dd>{format(ticket.updatedAt, "MMM d, HH:mm")}</dd></div>
            </dl>
          </div>

          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">SLA</h3>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">First response target</dt><dd className="font-mono text-xs">{policy.responseHours}h</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">First response</dt><dd className="text-xs">{ticket.firstResponseAt ? formatDuration(ticket.firstResponseAt - ticket.createdAt) : "Pending"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Resolution target</dt><dd className="font-mono text-xs">{policy.resolutionHours}h</dd></div>
              <div className="flex justify-between"><dt className="text-muted-foreground">Due</dt><dd className="text-xs">{format(sla.dueAt, "MMM d, HH:mm")}</dd></div>
            </dl>
          </div>
        </aside>
      </div>

      <Dialog open={resolveOpen} onOpenChange={setResolveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve {ticket.id}</DialogTitle>
            <DialogDescription>The requester will see this resolution and can reopen within {state.settings.reopenWindowDays} days.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Resolution category *</Label>
              <Select value={resCat} onValueChange={setResCat}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{RESOLUTION_CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Resolution note *</Label>
              <Textarea rows={4} value={resNote} onChange={(e) => setResNote(e.target.value)} placeholder="What was done to fix the issue?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResolveOpen(false)}>Cancel</Button>
            <Button onClick={confirmResolve}>Mark resolved</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
