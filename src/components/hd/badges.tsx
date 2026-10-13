import { cn } from "@/lib/utils";
import { PRIORITY_LABEL, STATUS_LABEL, formatDuration, slaInfo } from "@/lib/hd/rules";
import type { Priority, SlaPolicy, Status, Ticket } from "@/lib/hd/types";
import { Clock } from "lucide-react";

const statusCls: Record<Status, string> = {
  new: "bg-info/12 text-info border-info/30",
  open: "bg-primary/10 text-primary border-primary/30",
  pending: "bg-warning/15 text-warning-foreground border-warning/40",
  resolved: "bg-success/12 text-success border-success/30",
  closed: "bg-muted text-muted-foreground border-border",
};
const prioCls: Record<Priority, string> = {
  low: "text-muted-foreground",
  medium: "text-info",
  high: "text-warning-foreground",
  urgent: "text-destructive",
};
const prioDot: Record<Priority, string> = {
  low: "bg-muted-foreground/50",
  medium: "bg-info",
  high: "bg-warning",
  urgent: "bg-destructive",
};

export function StatusBadge({ status }: { status: Status }) {
  return <span className={cn("inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium", statusCls[status])}>{STATUS_LABEL[status]}</span>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium", prioCls[priority])}>
      <span className={cn("h-2 w-2 rounded-full", prioDot[priority])} />
      {PRIORITY_LABEL[priority]}
    </span>
  );
}

export function SlaBadge({ ticket, policies, now }: { ticket: Ticket; policies: SlaPolicy[]; now: number }) {
  const s = slaInfo(ticket, policies, now);
  const map = {
    on_track: ["bg-success/12 text-success border-success/30", `${formatDuration(s.remainingMs)} left`],
    at_risk: ["bg-warning/15 text-warning-foreground border-warning/40", `${formatDuration(s.remainingMs)} left`],
    breached: ["bg-destructive/12 text-destructive border-destructive/30", s.remainingMs < 0 ? `Breached ${formatDuration(s.remainingMs)}` : "Breached"],
    met: ["bg-muted text-muted-foreground border-border", "SLA met"],
  } as const;
  const [cls, label] = map[s.state];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap", cls)}>
      <Clock className="h-3 w-3" />
      {label}
    </span>
  );
}

export function UserAvatar({ name, className }: { name?: string; className?: string }) {
  const initials = (name ?? "?").split(" ").map((p) => p[0]).slice(0, 2).join("");
  return <span className={cn("inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-xs font-semibold text-primary", className)}>{initials}</span>;
}

export function StatCard({ label, value, hint, icon: Icon, tone = "primary" }: { label: string; value: string | number; hint?: string; icon: React.ComponentType<{ className?: string }>; tone?: "primary" | "success" | "warning" | "destructive" | "info" }) {
  const toneCls = { primary: "bg-primary/10 text-primary", success: "bg-success/12 text-success", warning: "bg-warning/15 text-warning-foreground", destructive: "bg-destructive/12 text-destructive", info: "bg-info/12 text-info" }[tone];
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <span className={cn("rounded-md p-1.5", toneCls)}><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function NoAccess() {
  return (
    <div className="rounded-lg border border-dashed p-12 text-center">
      <h2 className="text-lg font-semibold">Access restricted</h2>
      <p className="mt-1 text-sm text-muted-foreground">Your role doesn't have permission to view this page.</p>
    </div>
  );
}
