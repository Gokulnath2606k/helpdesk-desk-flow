import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, NoAccess, UserAvatar } from "@/components/hd/badges";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useHD } from "@/lib/hd/store";
import { ROLE_LABEL, downloadCsv } from "@/lib/hd/rules";
import type { Role } from "@/lib/hd/types";

export const Route = createFileRoute("/_workspace/admin/users")({
  head: () => ({ meta: [{ title: "Users & Roles — HelpDesk Pro" }, { name: "description", content: "Manage HelpDesk Pro users, roles and account status." }, { property: "og:title", content: "Users & Roles — HelpDesk Pro" }, { property: "og:description", content: "Manage users, roles and account status." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { user, state, update } = useHD();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<"all" | Role>("all");
  if (user?.role !== "admin") return <NoAccess />;

  const rows = state.users.filter((u) => (role === "all" || u.role === role) && `${u.name} ${u.email} ${u.department}`.toLowerCase().includes(q.toLowerCase()));

  const setUser = (id: string, patch: Partial<{ role: Role; active: boolean }>, action: string) =>
    update((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, ...patch } : u)) }), { action, target: state.users.find((u) => u.id === id)?.email ?? id });

  return (
    <div>
      <PageHeader
        title="Users & Roles"
        description={`${state.users.length} accounts · ${state.users.filter((u) => u.active).length} active`}
        actions={<Button variant="outline" size="sm" onClick={() => downloadCsv("users.csv", rows.map((u) => ({ Name: u.name, Email: u.email, Role: ROLE_LABEL[u.role], Department: u.department, Title: u.title, Active: u.active ? "Yes" : "No" })))}><Download className="mr-1 h-4 w-4" />Export CSV</Button>}
      />
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search name, email, department" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
          <SelectTrigger className="sm:w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="divide-y rounded-lg border bg-card">
        {rows.map((u) => (
          <div key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <UserAvatar name={u.name} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{u.name} {!u.active && <span className="ml-1 text-xs text-muted-foreground">(inactive)</span>}</p>
                <p className="truncate text-xs text-muted-foreground">{u.email} · {u.title}, {u.department}</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Select value={u.role} disabled={u.id === user.id} onValueChange={(v) => { setUser(u.id, { role: v as Role }, `Role changed to ${ROLE_LABEL[v as Role]}`); toast.success(`${u.name} is now ${ROLE_LABEL[v as Role]}`); }}>
                <SelectTrigger className="w-44" aria-label={`Role for ${u.name}`}><SelectValue /></SelectTrigger>
                <SelectContent>{(Object.keys(ROLE_LABEL) as Role[]).map((r) => <SelectItem key={r} value={r}>{ROLE_LABEL[r]}</SelectItem>)}</SelectContent>
              </Select>
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Switch checked={u.active} disabled={u.id === user.id} aria-label={`Active status for ${u.name}`} onCheckedChange={(c) => { setUser(u.id, { active: c }, c ? "User activated" : "User deactivated"); toast.success(`${u.name} ${c ? "activated" : "deactivated"}`); }} />
                Active
              </label>
            </div>
          </div>
        ))}
        {!rows.length && <p className="p-8 text-center text-sm text-muted-foreground">No users match.</p>}
      </div>
    </div>
  );
}
