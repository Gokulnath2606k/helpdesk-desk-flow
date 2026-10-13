import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createSeed } from "./seed";
import { canTransition, STATUS_LABEL } from "./rules";
import type { HDState, Priority, Status, Ticket, User } from "./types";

const DATA_KEY = "helpdesk-pro-data-v1";
const SESSION_KEY = "helpdesk-pro-session-v1";

const uid = () => Math.random().toString(36).slice(2, 10);

export interface NewTicketInput {
  title: string;
  description: string;
  category: string;
  subcategory: string;
  priority: Priority;
  department: string;
  impact: Ticket["impact"];
  attachments: { name: string; size: number }[];
}

interface Ctx {
  ready: boolean;
  state: HDState;
  user: User | null;
  userById: (id: string | null | undefined) => User | undefined;
  login: (userId: string) => void;
  logout: () => void;
  createTicket: (input: NewTicketInput) => Ticket;
  addComment: (ticketId: string, body: string, internal: boolean) => void;
  changeStatus: (ticketId: string, to: Status, resolution?: { category: string; note: string }) => boolean;
  assign: (ticketId: string, assigneeId: string | null) => void;
  setPriority: (ticketId: string, p: Priority) => void;
  addAttachment: (ticketId: string, a: { name: string; size: number }) => void;
  markRead: (id?: string) => void;
  update: (fn: (s: HDState) => HDState, audit?: { action: string; target: string }) => void;
  resetDemo: () => void;
}

const HDContext = createContext<Ctx | null>(null);

export function HDProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HDState>(() => createSeed(0));
  const [userId, setUserId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DATA_KEY);
      setState(raw ? (JSON.parse(raw) as HDState) : createSeed());
      setUserId(localStorage.getItem(SESSION_KEY));
    } catch {
      setState(createSeed());
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(DATA_KEY, JSON.stringify(state));
  }, [state, ready]);

  const user = state.users.find((u) => u.id === userId) ?? null;
  const actor = user?.id ?? "system";

  const userById = useCallback((id: string | null | undefined) => state.users.find((u) => u.id === id), [state.users]);

  const notify = (s: HDState, userIds: (string | null | undefined)[], text: string, ticketId?: string): HDState => {
    const ids = [...new Set(userIds.filter((x): x is string => !!x && x !== actor))];
    return { ...s, notifications: [...ids.map((id) => ({ id: uid(), userId: id, text, ticketId, read: false, at: Date.now() })), ...s.notifications] };
  };

  const patchTicket = (s: HDState, id: string, fn: (t: Ticket) => Ticket): HDState => ({
    ...s,
    tickets: s.tickets.map((t) => (t.id === id ? { ...fn(t), updatedAt: Date.now() } : t)),
  });

  const event = (action: string) => ({ id: uid(), at: Date.now(), actorId: actor, action });

  const value: Ctx = {
    ready,
    state,
    user,
    userById,
    login: (id) => {
      localStorage.setItem(SESSION_KEY, id);
      setUserId(id);
    },
    logout: () => {
      localStorage.removeItem(SESSION_KEY);
      setUserId(null);
    },
    createTicket: (input) => {
      const now = Date.now();
      const team = input.category === "Security" ? "Security Operations" : input.category === "Network" || input.subcategory === "VPN" ? "Infrastructure" : "Tier 1 Service Desk";
      const ticket: Ticket = {
        ...input,
        id: `HD-${state.nextTicketNo}`,
        status: "new",
        requesterId: actor,
        assigneeId: null,
        team,
        createdAt: now,
        updatedAt: now,
        comments: [],
        history: [{ id: uid(), at: now, actorId: actor, action: "Ticket created" }],
      };
      setState((s) => {
        let n: HDState = { ...s, tickets: [ticket, ...s.tickets], nextTicketNo: s.nextTicketNo + 1 };
        const teamMembers = s.teams.find((t) => t.name === team)?.memberIds ?? [];
        n = notify(n, teamMembers, `New ${input.priority} ticket ${ticket.id} in ${team} queue`, ticket.id);
        return n;
      });
      return ticket;
    },
    addComment: (ticketId, body, internal) =>
      setState((s) => {
        const t = s.tickets.find((x) => x.id === ticketId)!;
        let n = patchTicket(s, ticketId, (t) => ({
          ...t,
          firstResponseAt: t.firstResponseAt ?? (!internal && user?.role !== "employee" ? Date.now() : undefined),
          comments: [...t.comments, { id: uid(), authorId: actor, body, internal, createdAt: Date.now() }],
          history: [...t.history, event(internal ? "Added internal note" : "Posted public reply")],
        }));
        if (!internal) n = notify(n, [t.requesterId, t.assigneeId], `${user?.name} replied on ${ticketId}`, ticketId);
        return n;
      }),
    changeStatus: (ticketId, to, resolution) => {
      const t = state.tickets.find((x) => x.id === ticketId);
      if (!t || !canTransition(t.status, to)) return false;
      if (to === "resolved" && (!resolution?.category || !resolution.note.trim())) return false;
      const label = t.status === "resolved" && to === "open" ? "Ticket reopened" : `Status changed ${STATUS_LABEL[t.status]} → ${STATUS_LABEL[to]}`;
      setState((s) => {
        let n = patchTicket(s, ticketId, (t) => ({
          ...t,
          status: to,
          resolvedAt: to === "resolved" ? Date.now() : to === "open" ? undefined : t.resolvedAt,
          closedAt: to === "closed" ? Date.now() : t.closedAt,
          resolutionCategory: to === "resolved" ? resolution!.category : t.resolutionCategory,
          resolutionNote: to === "resolved" ? resolution!.note : t.resolutionNote,
          history: [...t.history, event(label)],
        }));
        n = notify(n, [t.requesterId, t.assigneeId], `${ticketId}: ${label}`, ticketId);
        n = { ...n, audit: [{ id: uid(), at: Date.now(), actorId: actor, action: label, target: ticketId }, ...n.audit] };
        return n;
      });
      return true;
    },
    assign: (ticketId, assigneeId) =>
      setState((s) => {
        const name = s.users.find((u) => u.id === assigneeId)?.name;
        let n = patchTicket(s, ticketId, (t) => ({
          ...t,
          assigneeId,
          status: t.status === "new" && assigneeId ? "open" : t.status,
          history: [...t.history, event(assigneeId ? (assigneeId === actor ? `Claimed by ${name}` : `Assigned to ${name}`) : "Unassigned")],
        }));
        n = notify(n, [assigneeId], `${ticketId} was assigned to you`, ticketId);
        n = { ...n, audit: [{ id: uid(), at: Date.now(), actorId: actor, action: assigneeId ? `Assigned to ${name}` : "Unassigned", target: ticketId }, ...n.audit] };
        return n;
      }),
    setPriority: (ticketId, p) =>
      setState((s) => patchTicket(s, ticketId, (t) => ({ ...t, priority: p, history: [...t.history, event(`Priority changed ${t.priority} → ${p}`)] }))),
    addAttachment: (ticketId, a) =>
      setState((s) => patchTicket(s, ticketId, (t) => ({ ...t, attachments: [...t.attachments, a], history: [...t.history, event(`Attached ${a.name}`)] }))),
    markRead: (id) =>
      setState((s) => ({ ...s, notifications: s.notifications.map((n) => (n.userId === actor && (!id || n.id === id) ? { ...n, read: true } : n)) })),
    update: (fn, audit) =>
      setState((s) => {
        const n = fn(s);
        return audit ? { ...n, audit: [{ id: uid(), at: Date.now(), actorId: actor, ...audit }, ...n.audit] } : n;
      }),
    resetDemo: () => setState(createSeed()),
  };

  return <HDContext.Provider value={value}>{children}</HDContext.Provider>;
}

export function useHD() {
  const ctx = useContext(HDContext);
  if (!ctx) throw new Error("useHD must be used inside HDProvider");
  return ctx;
}

/** Ticks every 30s so SLA timers stay live. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function useVisibleTickets() {
  const { state, user } = useHD();
  return useMemo(() => (user?.role === "employee" ? state.tickets.filter((t) => t.requesterId === user.id) : state.tickets), [state.tickets, user]);
}
