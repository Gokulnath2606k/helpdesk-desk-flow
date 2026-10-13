import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BookOpen, Search, ThumbsUp, Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useHD } from "@/lib/hd/store";
import { PageHeader } from "@/components/hd/badges";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_workspace/kb/")({
  head: () => ({
    meta: [
      { title: "Knowledge Base — HelpDesk Pro" },
      { name: "description", content: "Self-service IT help articles for hardware, software, VPN, email and security." },
      { property: "og:title", content: "Knowledge Base — HelpDesk Pro" },
      { property: "og:description", content: "Fix common IT issues yourself." },
    ],
  }),
  component: KB,
});

const TOPICS = ["All", "Hardware", "Software", "VPN & Access", "Email", "Security"];

function KB() {
  const { state } = useHD();
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("All");
  const list = state.articles.filter((a) => (topic === "All" || a.topic === topic) && `${a.title} ${a.summary} ${a.body.join(" ")}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader title="Knowledge base" description="Find answers before opening a ticket." />
      <div className="relative max-w-xl">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles…" className="h-11 pl-9" />
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {TOPICS.map((t) => (
          <button key={t} onClick={() => setTopic(t)} className={cn("rounded-full border px-3 py-1 text-sm transition", topic === t ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40")}>{t}</button>
        ))}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.length === 0 && <p className="text-sm text-muted-foreground">No articles found.</p>}
        {list.map((a) => (
          <Link key={a.id} to="/kb/$articleId" params={{ articleId: a.id }} className="group flex flex-col rounded-lg border bg-card p-5 transition hover:border-primary/40 hover:shadow-sm">
            <span className="font-mono text-[11px] uppercase tracking-wider text-primary">{a.topic}</span>
            <h3 className="mt-2 flex items-start gap-2 font-semibold group-hover:text-primary"><BookOpen className="mt-0.5 h-4 w-4 shrink-0" />{a.title}</h3>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{a.summary}</p>
            <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{a.views.toLocaleString()}</span>
              <span className="flex items-center gap-1"><ThumbsUp className="h-3.5 w-3.5" />{Math.round((a.helpful / Math.max(1, a.helpful + a.notHelpful)) * 100)}% helpful</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
