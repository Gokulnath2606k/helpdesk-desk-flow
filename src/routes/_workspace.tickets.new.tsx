import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BookOpen, Paperclip, X, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useHD } from "@/lib/hd/store";
import { PRIORITY_LABEL } from "@/lib/hd/rules";
import { PageHeader } from "@/components/hd/badges";
import type { Impact, Priority } from "@/lib/hd/types";
import { toast } from "sonner";

export const Route = createFileRoute("/_workspace/tickets/new")({
  validateSearch: (s: Record<string, unknown>): { title?: string } => ({ title: typeof s.title === "string" ? s.title : undefined }),
  head: () => ({
    meta: [
      { title: "New Ticket — HelpDesk Pro" },
      { name: "description", content: "Submit a new IT support request." },
      { property: "og:title", content: "New Ticket — HelpDesk Pro" },
      { property: "og:description", content: "Report an IT issue to the service desk." },
    ],
  }),
  component: NewTicket,
});

const IMPACTS: [Impact, string][] = [["individual", "Just me"], ["team", "My team"], ["department", "My department"], ["organization", "Whole company"]];

function NewTicket() {
  const { state, user, createTicket } = useHD();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [title, setTitle] = useState(search.title ?? "");
  const [category, setCategory] = useState("");
  const [sub, setSub] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [department, setDepartment] = useState(user!.department);
  const [impact, setImpact] = useState<Impact>("individual");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<{ name: string; size: number }[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deflected, setDeflected] = useState<Record<string, boolean>>({});

  const subs = state.categories.find((c) => c.name === category)?.subcategories ?? [];
  const suggestions = useMemo(() => {
    const words = `${title} ${category}`.toLowerCase().split(/\W+/).filter((w) => w.length > 3);
    if (!words.length) return [];
    return state.articles.filter((a) => words.some((w) => `${a.title} ${a.summary} ${a.topic}`.toLowerCase().includes(w))).slice(0, 3);
  }, [title, category, state.articles]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (title.trim().length < 8) err.title = "Title must be at least 8 characters.";
    if (!category) err.category = "Select a category.";
    if (!sub) err.sub = "Select a subcategory.";
    if (description.trim().length < 20) err.description = "Describe the issue in at least 20 characters.";
    setErrors(err);
    if (Object.keys(err).length) return toast.error("Please complete the required fields.");
    const t = createTicket({ title: title.trim(), description: description.trim(), category, subcategory: sub, priority, department, impact, attachments: files });
    toast.success(`Ticket ${t.id} submitted`);
    navigate({ to: "/tickets/$ticketId", params: { ticketId: t.id } });
  };

  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="text-xs text-destructive">{errors[k]}</p> : null);

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Submit a ticket" description="Give us the details and we'll route it to the right team." />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <form onSubmit={submit} className="space-y-5 rounded-lg border bg-card p-6" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="title">Title *</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short summary of the issue" aria-invalid={!!errors.title} />
            <Err k="title" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Category *</Label>
              <Select value={category} onValueChange={(v) => { setCategory(v); setSub(""); }}>
                <SelectTrigger aria-invalid={!!errors.category}><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>{state.categories.map((c) => <SelectItem key={c.name} value={c.name}>{c.name}</SelectItem>)}</SelectContent>
              </Select>
              <Err k="category" />
            </div>
            <div className="space-y-1.5">
              <Label>Subcategory *</Label>
              <Select value={sub} onValueChange={setSub} disabled={!category}>
                <SelectTrigger aria-invalid={!!errors.sub}><SelectValue placeholder={category ? "Select subcategory" : "Choose category first"} /></SelectTrigger>
                <SelectContent>{subs.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
              <Err k="sub" />
            </div>
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(PRIORITY_LABEL).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={department} onValueChange={setDepartment}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{state.departments.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Impact — who is affected?</Label>
            <RadioGroup value={impact} onValueChange={(v) => setImpact(v as Impact)} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {IMPACTS.map(([v, l]) => (
                <Label key={v} htmlFor={`imp-${v}`} className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm font-normal has-[:checked]:border-primary has-[:checked]:bg-accent/60">
                  <RadioGroupItem id={`imp-${v}`} value={v} />{l}
                </Label>
              ))}
            </RadioGroup>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="desc">Description *</Label>
            <Textarea id="desc" rows={7} value={description} onChange={(e) => setDescription(e.target.value)} placeholder={"What happened?\nWhat did you expect?\nSteps to reproduce, error messages…"} aria-invalid={!!errors.description} />
            <div className="flex justify-between"><Err k="description" /><span className="ml-auto text-xs text-muted-foreground">{description.length} chars</span></div>
          </div>
          <div className="space-y-2">
            <Label>Attachments</Label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed p-5 text-sm text-muted-foreground hover:border-primary/50">
              <Paperclip className="h-5 w-5" />
              <span>Click to attach screenshots or documents (max 10MB each)</span>
              <input type="file" multiple className="sr-only" onChange={(e) => {
                const list = Array.from(e.target.files ?? []);
                const big = list.filter((f) => f.size > 10_000_000);
                if (big.length) toast.error(`${big.map((f) => f.name).join(", ")} exceeds 10MB`);
                setFiles((f) => [...f, ...list.filter((x) => x.size <= 10_000_000).map((x) => ({ name: x.name, size: x.size }))]);
                e.target.value = "";
              }} />
            </label>
            {files.map((f, i) => (
              <div key={i} className="flex items-center gap-2 rounded-md bg-muted px-3 py-2 text-sm">
                <Paperclip className="h-4 w-4 text-muted-foreground" /><span className="flex-1 truncate">{f.name}</span><span className="text-xs text-muted-foreground">{(f.size / 1024).toFixed(0)} KB</span>
                <button type="button" onClick={() => setFiles((x) => x.filter((_, j) => j !== i))} aria-label="Remove"><X className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2 border-t pt-5">
            <Button type="button" variant="ghost" asChild><Link to="/tickets">Cancel</Link></Button>
            <Button type="submit">Submit ticket</Button>
          </div>
        </form>

        <aside className="space-y-4">
          <div className="rounded-lg border bg-card p-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold"><Lightbulb className="h-4 w-4 text-warning-foreground" />Did this solve your issue?</h3>
            {suggestions.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">Start typing a title and we'll suggest knowledge base articles.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {suggestions.map((a) => (
                  <div key={a.id} className="rounded-md border p-3">
                    <Link to="/kb/$articleId" params={{ articleId: a.id }} className="flex items-start gap-2 text-sm font-medium hover:text-primary"><BookOpen className="mt-0.5 h-4 w-4 shrink-0" />{a.title}</Link>
                    <p className="mt-1 text-xs text-muted-foreground">{a.summary}</p>
                    {deflected[a.id] === undefined ? (
                      <div className="mt-2 flex gap-2">
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => { setDeflected((d) => ({ ...d, [a.id]: true })); toast.success("Great! No ticket needed."); navigate({ to: "/kb/$articleId", params: { articleId: a.id } }); }}>Yes, solved</Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setDeflected((d) => ({ ...d, [a.id]: false }))}>No</Button>
                      </div>
                    ) : <p className="mt-2 text-xs text-muted-foreground">Thanks for the feedback.</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-lg border bg-card p-4 text-sm">
            <h3 className="font-semibold">Response targets</h3>
            <ul className="mt-2 space-y-1.5 text-muted-foreground">
              {state.sla.map((s) => <li key={s.priority} className="flex justify-between"><span>{PRIORITY_LABEL[s.priority]}</span><span className="font-mono text-xs">{s.responseHours}h / {s.resolutionHours}h</span></li>)}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">First response / resolution</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
