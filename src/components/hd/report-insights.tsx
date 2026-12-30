import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles, ShieldCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useHD, useNow } from "@/lib/hd/store";
import { buildReportInput, defaultReportFilters, isReportAdmin, reportFiltersSchema, type ReportFilters, type ReportInsight } from "@/lib/hd/report-data";
import { generateReportInsights } from "@/lib/hd/report-insights.functions";
import { STATUS_LABEL, PRIORITY_LABEL } from "@/lib/hd/rules";

function Filter({ id, label, value, options, disabled, onChange }: { id: string; label: string; value: string; options: { value: string; label: string }[]; disabled: boolean; onChange: (value: string) => void }) {
  return <div className="min-w-0 space-y-1.5"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange} disabled={disabled}><SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All {label.toLowerCase()}</SelectItem>{options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select></div>;
}

export function ReportInsights() {
  const { state, user } = useHD();
  const now = useNow();
  const [filters, setFilters] = useState<ReportFilters>(() => defaultReportFilters(now));
  const [access, setAccess] = useState<"checking" | "signed_out" | "denied" | "admin">("checking");
  const [busy, setBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ insights: ReportInsight; generatedAt: string; key: string } | null>(null);
  const generate = useServerFn(generateReportInsights);
  useEffect(() => {
    let active = true;
    async function check() {
      const { data: auth } = await supabase.auth.getUser();
      if (!active) return;
      if (!auth.user) { setAccess("signed_out"); return; }
      const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", auth.user.id);
      if (active) setAccess(!error && isReportAdmin(data ?? []) ? "admin" : "denied");
    }
    void check();
    const { data: subscription } = supabase.auth.onAuthStateChange(() => { queueMicrotask(() => { if (active) void check(); }); });
    return () => { active = false; subscription.subscription.unsubscribe(); };
  }, []);
  const validation = reportFiltersSchema.safeParse(filters);
  const report = useMemo(() => {
    if (!reportFiltersSchema.safeParse(filters).success) return null;
    return buildReportInput(state.tickets, state.sla, filters, now);
  }, [state.tickets, state.sla, filters, now]);
  const key = report ? JSON.stringify({ filters: report.filters, current: report.current, previous: report.previous, daily: report.daily }) : "";
  const visibleResult = result?.key === key ? result : null;
  const change = (field: keyof ReportFilters, value: string) => { setFilters((f) => ({ ...f, [field]: value })); setError(""); };
  async function signIn(provider: "google" | "lovable") {
    setError(""); setAuthBusy(true);
    sessionStorage.setItem("helpdesk-ai-return", "/reports");
    try {
      const response = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (response.error) { sessionStorage.removeItem("helpdesk-ai-return"); setError("Sign-in failed. Please try again."); }
    } catch { setError("Sign-in failed. Please try again."); }
    finally { setAuthBusy(false); }
  }
  async function analyze() {
    if (!report || report.current.total === 0 || busy || access !== "admin") return;
    setBusy(true); setError(""); setResult(null);
    try {
      const response = await generate({ data: report });
      setResult({ ...response, key });
    } catch (error) { setError(error instanceof Error ? error.message : "AI could not complete the report. Please try again later."); }
    finally { setBusy(false); }
  }
  if (user?.role !== "admin") return null;
  const names = (values: string[]) => [...new Set(values)].filter((s) => s && s !== "all").map((value) => ({ value, label: value }));
  return <section className="space-y-5 border-y py-6" aria-labelledby="ai-report-title">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="ai-report-title" className="flex items-center gap-2 text-lg font-semibold"><Sparkles className="h-5 w-5 text-primary" />AI report insights</h2><span className="flex items-center gap-1.5 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4" />Administrator access</span></div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="min-w-0 space-y-1.5"><Label htmlFor="ai-from">Created from (UTC)</Label><Input id="ai-from" type="date" className="w-full min-w-0" value={filters.from} max={filters.to} disabled={busy} onChange={(e) => change("from", e.target.value)} /></div>
      <div className="min-w-0 space-y-1.5"><Label htmlFor="ai-to">Created through (UTC)</Label><Input id="ai-to" type="date" className="w-full min-w-0" value={filters.to} min={filters.from} disabled={busy} onChange={(e) => change("to", e.target.value)} /></div>
      <Filter id="ai-status" label="Status" value={filters.status} disabled={busy} options={Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label }))} onChange={(v) => change("status", v)} />
      <Filter id="ai-priority" label="Priority" value={filters.priority} disabled={busy} options={Object.entries(PRIORITY_LABEL).map(([value, label]) => ({ value, label }))} onChange={(v) => change("priority", v)} />
      <Filter id="ai-category" label="Category" value={filters.category} disabled={busy} options={names([...state.categories.map((c) => c.name), ...state.tickets.map((t) => t.category)])} onChange={(v) => change("category", v)} />
      <Filter id="ai-department" label="Department" value={filters.department} disabled={busy} options={names([...state.departments, ...state.tickets.map((t) => t.department)])} onChange={(v) => change("department", v)} />
      <Filter id="ai-team" label="Team" value={filters.team} disabled={busy} options={names([...state.teams.map((t) => t.name), ...state.tickets.map((t) => t.team)])} onChange={(v) => change("team", v)} />
      <div className="flex items-end"><Button variant="outline" disabled={busy} onClick={() => { setFilters(defaultReportFilters(now)); setError(""); }}>Reset filters</Button></div>
    </div>
    {!validation.success && <p role="alert" className="text-sm text-destructive">{validation.error.issues[0]?.message}</p>}
    {report && <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm"><span><strong className="tabular-nums">{report.current.total}</strong> matching tickets</span><span><strong>{report.current.active}</strong> active</span><span><strong>{report.current.breached}</strong> breached</span><span className="text-muted-foreground">Compared with {report.previousFrom} – {report.previousTo}</span></div>}
    {report?.current.total === 0 && <p className="text-sm text-muted-foreground">No tickets match this date range and filters.</p>}
    {access === "signed_out" && <div className="space-y-3"><p className="text-sm text-muted-foreground">Sign in with your authorized administrator account to generate AI insights.</p><div className="flex flex-wrap gap-2"><Button variant="outline" disabled={authBusy} onClick={() => void signIn("google")}><svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>Continue with Google</Button><Button variant="outline" disabled={authBusy} onClick={() => void signIn("lovable")}><LovableMark />Continue with Lovable</Button></div></div>}
    {access === "denied" && <div className="flex flex-wrap items-center gap-3"><p role="status" className="text-sm text-muted-foreground">This account does not have AI administrator access.</p><Button variant="outline" size="sm" onClick={() => void supabase.auth.signOut()}>Switch account</Button></div>}
    <div className="flex flex-wrap items-center gap-3"><Button disabled={busy || access !== "admin" || !report || report.current.total === 0} onClick={() => void analyze()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{busy ? "Analyzing report…" : "Generate insights"}</Button>{busy && <span role="status" className="text-sm text-muted-foreground">Reviewing ticket trends and operational priorities…</span>}{access === "checking" && <span role="status" className="text-sm text-muted-foreground">Checking administrator access…</span>}</div>
    {error && <p role="alert" className="break-words text-sm text-destructive">{error}</p>}
    {result && !visibleResult && <p role="status" className="text-sm text-muted-foreground">The report data or filters changed. Generate new insights for this selection.</p>}
    {visibleResult && access === "admin" && <div className="space-y-6" aria-live="polite">
      <div className="space-y-2"><div className="flex flex-wrap justify-between gap-2"><h3 className="font-semibold">Summary</h3><span className="text-xs text-muted-foreground">Generated {new Date(visibleResult.generatedAt).toLocaleString()}</span></div><p className="max-w-4xl break-words text-sm leading-relaxed">{visibleResult.insights.summary}</p></div>
      <div className="space-y-3"><h3 className="font-semibold">Ticket trends</h3><div className="grid gap-3 lg:grid-cols-2">{visibleResult.insights.trends.map((trend, i) => <article key={i} className="space-y-2 rounded-md border bg-card p-4"><h4 className="break-words text-sm font-semibold">{trend.title}</h4><p className="break-words text-sm">{trend.finding}</p><p className="break-words text-xs text-muted-foreground">{trend.evidence}</p></article>)}</div></div>
      <div className="space-y-3"><h3 className="font-semibold">Recommended actions</h3><ol className="divide-y">{visibleResult.insights.actions.map((action, i) => <li key={i} className="space-y-2 py-4"><div className="flex items-start gap-3"><span className="text-sm font-semibold text-primary">{i + 1}.</span><div className="min-w-0 space-y-2"><p className="break-words text-sm font-semibold">{action.action}</p><p className="break-words text-sm">{action.rationale}</p><p className="break-words text-xs text-muted-foreground"><span className="capitalize">{action.priority}</span> priority · Suggested owner: {action.owner}</p><p className="break-words text-xs text-muted-foreground">Success measure: {action.successMeasure}</p></div></div></li>)}</ol></div>
      <div className="space-y-2 border-t pt-4"><h3 className="text-sm font-semibold">Data limitations</h3><ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">{visibleResult.insights.limitations.map((s, i) => <li key={i} className="break-words">{s}</li>)}</ul><p className="text-xs text-muted-foreground">AI-generated recommendations; review before taking action. Source: current workspace ticket data.</p></div>
    </div>}
  </section>;
}
