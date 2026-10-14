import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, NoAccess } from "@/components/hd/badges";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useHD } from "@/lib/hd/store";
import { PRIORITY_LABEL } from "@/lib/hd/rules";
import type { SlaPolicy, Settings } from "@/lib/hd/types";

export const Route = createFileRoute("/_workspace/admin/settings")({
  head: () => ({ meta: [{ title: "Configuration — HelpDesk Pro" }, { name: "description", content: "Configure SLA targets, ticket categories and desk settings." }, { property: "og:title", content: "Configuration — HelpDesk Pro" }, { property: "og:description", content: "SLA targets, categories and desk settings." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Page,
});

function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border bg-card">
      <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">{title}</h2><p className="text-xs text-muted-foreground">{desc}</p></div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Page() {
  const { user, state, update } = useHD();
  const [sla, setSla] = useState<SlaPolicy[]>(state.sla);
  const [settings, setSettings] = useState<Settings>(state.settings);
  const [newCat, setNewCat] = useState("");
  const [newSub, setNewSub] = useState<Record<string, string>>({});
  if (user?.role !== "admin") return <NoAccess />;

  const saveSla = () => {
    if (sla.some((p) => p.responseHours <= 0 || p.resolutionHours <= 0 || p.responseHours > p.resolutionHours)) return toast.error("Response must be positive and no longer than resolution.");
    update((s) => ({ ...s, sla }), { action: "Updated SLA policies", target: "SLA" });
    toast.success("SLA policies saved");
  };
  const setCats = (fn: (c: typeof state.categories) => typeof state.categories, action: string) => update((s) => ({ ...s, categories: fn(s.categories) }), { action, target: "Categories" });

  return (
    <div className="space-y-6">
      <PageHeader title="Configuration" description="SLA targets, ticket categories and general desk settings." />
      <Section title="SLA policies" desc="Hours allowed per priority. Tickets turn at-risk when under 25% of resolution time remains.">
        <div className="grid gap-3">
          <div className="grid grid-cols-3 gap-3 text-xs font-medium text-muted-foreground"><span>Priority</span><span>First response (h)</span><span>Resolution (h)</span></div>
          {sla.map((p, i) => (
            <div key={p.priority} className="grid grid-cols-3 items-center gap-3">
              <span className="text-sm font-medium">{PRIORITY_LABEL[p.priority]}</span>
              {(["responseHours", "resolutionHours"] as const).map((k) => (
                <Input key={k} type="number" min={1} value={p[k]} aria-label={`${PRIORITY_LABEL[p.priority]} ${k}`} onChange={(e) => setSla(sla.map((x, j) => (j === i ? { ...x, [k]: Number(e.target.value) } : x)))} />
              ))}
            </div>
          ))}
          <div><Button size="sm" onClick={saveSla}>Save SLA policies</Button></div>
        </div>
      </Section>

      <Section title="Categories" desc="Categories and subcategories offered when employees submit a ticket.">
        <div className="space-y-3">
          {state.categories.map((c) => (
            <div key={c.name} className="rounded-md border p-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{c.name}</p>
                <Button variant="ghost" size="sm" onClick={() => setCats((cs) => cs.filter((x) => x.name !== c.name), `Removed category ${c.name}`)}>Remove</Button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {c.subcategories.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs">
                    {s}
                    <button aria-label={`Remove ${s}`} onClick={() => setCats((cs) => cs.map((x) => (x.name === c.name ? { ...x, subcategories: x.subcategories.filter((y) => y !== s) } : x)), `Removed subcategory ${s}`)}><X className="h-3 w-3" /></button>
                  </span>
                ))}
                <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); const v = (newSub[c.name] ?? "").trim(); if (!v || c.subcategories.includes(v)) return; setCats((cs) => cs.map((x) => (x.name === c.name ? { ...x, subcategories: [...x.subcategories, v] } : x)), `Added subcategory ${v}`); setNewSub({ ...newSub, [c.name]: "" }); }}>
                  <Input className="h-7 w-32 text-xs" placeholder="Add subcategory" value={newSub[c.name] ?? ""} onChange={(e) => setNewSub({ ...newSub, [c.name]: e.target.value })} />
                </form>
              </div>
            </div>
          ))}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const v = newCat.trim(); if (!v || state.categories.some((c) => c.name === v)) return; setCats((cs) => [...cs, { name: v, subcategories: [] }], `Added category ${v}`); setNewCat(""); toast.success(`Category ${v} added`); }}>
            <Input placeholder="New category name" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
            <Button type="submit" variant="outline"><Plus className="mr-1 h-4 w-4" />Add</Button>
          </form>
        </div>
      </Section>

      <Section title="General" desc="Desk-wide behaviour and announcements.">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5"><Label htmlFor="cn">Company name</Label><Input id="cn" value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} /></div>
          <div className="space-y-1.5"><Label htmlFor="rw">Reopen window (days)</Label><Input id="rw" type="number" min={0} value={settings.reopenWindowDays} onChange={(e) => setSettings({ ...settings, reopenWindowDays: Number(e.target.value) })} /></div>
          <div className="space-y-1.5"><Label htmlFor="ac">Auto-close resolved after (days)</Label><Input id="ac" type="number" min={1} value={settings.autoCloseDays} onChange={(e) => setSettings({ ...settings, autoCloseDays: Number(e.target.value) })} /></div>
          <div className="flex items-center gap-2 pt-6"><Switch id="en" checked={settings.emailNotifications} onCheckedChange={(c) => setSettings({ ...settings, emailNotifications: c })} /><Label htmlFor="en">Email notifications</Label></div>
          <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="an">Announcement banner</Label><Textarea id="an" value={settings.announcement} onChange={(e) => setSettings({ ...settings, announcement: e.target.value })} /></div>
        </div>
        <Button size="sm" className="mt-4" onClick={() => { update((s) => ({ ...s, settings }), { action: "Updated general settings", target: "Settings" }); toast.success("Settings saved"); }}>Save settings</Button>
      </Section>
    </div>
  );
}
