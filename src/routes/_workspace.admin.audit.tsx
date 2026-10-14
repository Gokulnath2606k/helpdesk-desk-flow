import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Search } from "lucide-react";
import { format } from "date-fns";
import { PageHeader, NoAccess, UserAvatar } from "@/components/hd/badges";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useHD } from "@/lib/hd/store";
import { downloadCsv } from "@/lib/hd/rules";

export const Route = createFileRoute("/_workspace/admin/audit")({
  head: () => ({ meta: [{ title: "Audit Log — HelpDesk Pro" }, { name: "description", content: "Full record of administrative and ticket actions in HelpDesk Pro." }, { property: "og:title", content: "Audit Log — HelpDesk Pro" }, { property: "og:description", content: "Full record of admin and ticket actions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Page() {
  const { user, state, userById } = useHD();
  const [q, setQ] = useState("");
  if (user?.role !== "admin") return <NoAccess />;
  const rows = state.audit.filter((a) => `${a.action} ${a.target} ${userById(a.actorId)?.name ?? "System"}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader
        title="Audit Log"
        description={`${state.audit.length} recorded actions`}
        actions={<Button variant="outline" size="sm" onClick={() => downloadCsv("audit-log.csv", rows.map((a) => ({ Time: new Date(a.at).toISOString(), Actor: userById(a.actorId)?.name ?? "System", Action: a.action, Target: a.target })))}><Download className="mr-1 h-4 w-4" />Export CSV</Button>}
      />
      <div className="relative mb-4">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input className="pl-8" placeholder="Search actions, targets or people" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="divide-y rounded-lg border bg-card">
        {rows.map((a) => (
          <div key={a.id} className="flex items-center gap-3 px-4 py-3">
            <UserAvatar name={userById(a.actorId)?.name ?? "System"} className="h-7 w-7" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm"><span className="font-medium">{userById(a.actorId)?.name ?? "System"}</span> · {a.action}</p>
              <p className="font-mono text-xs text-muted-foreground">{a.target}</p>
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">{format(a.at, "MMM d, HH:mm")}</span>
          </div>
        ))}
        {!rows.length && <p className="p-8 text-center text-sm text-muted-foreground">No audit entries.</p>}
      </div>
    </div>
  );
}
