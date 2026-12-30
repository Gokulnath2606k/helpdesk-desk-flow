import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Headset, ShieldCheck, Timer, BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useHD } from "@/lib/hd/store";
import { DEMO_IDS } from "@/lib/hd/seed";
import { ROLE_LABEL } from "@/lib/hd/rules";
import { UserAvatar } from "@/components/hd/badges";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — HelpDesk Pro" },
      { name: "description", content: "Sign in to HelpDesk Pro, the enterprise IT ticket management system." },
      { property: "og:title", content: "Sign in — HelpDesk Pro" },
      { property: "og:description", content: "Report IT issues, track SLAs and resolve tickets faster." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Login,
});

function Login() {
  const { state, user, login, ready } = useHD();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (ready && user) {
      const returnToReports = sessionStorage.getItem("helpdesk-ai-return") === "/reports";
      sessionStorage.removeItem("helpdesk-ai-return");
      navigate({ to: returnToReports ? "/reports" : "/dashboard" });
    }
  }, [ready, user, navigate]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = state.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    if (!u || password.length < 4) return toast.error("Invalid email or password");
    if (!u.active) return toast.error("This account is deactivated. Contact your administrator.");
    login(u.id);
  };

  const demos = [DEMO_IDS.employee, DEMO_IDS.agent, DEMO_IDS.admin].map((id) => state.users.find((u) => u.id === id)!);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-sidebar-primary p-2 text-sidebar-primary-foreground"><Headset className="h-5 w-5" /></span>
          <span className="text-lg font-semibold text-sidebar-accent-foreground">HelpDesk Pro</span>
        </div>
        <div className="max-w-md">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-sidebar-primary">Enterprise Service Desk</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight text-sidebar-accent-foreground">Every IT request, tracked from first report to final resolution.</h1>
          <ul className="mt-10 space-y-4 text-sm">
            {[
              [Timer, "SLA timers on every ticket with breach alerts"],
              [ShieldCheck, "Role-based access for employees, agents and admins"],
              [BookOpen, "Self-service knowledge base that deflects common issues"],
            ].map(([Icon, t], i) => {
              const I = Icon as typeof Timer;
              return (
                <li key={i} className="flex items-center gap-3"><I className="h-4 w-4 text-sidebar-primary" />{t as string}</li>
              );
            })}
          </ul>
        </div>
        <p className="font-mono text-xs text-sidebar-foreground/60">{state.settings.companyName} · Internal use only</p>
      </aside>

      <main className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">Use your corporate account.</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Work email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@northwind.io" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pw">Password</Label>
              <Input id="pw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
            </div>
            <Button type="submit" className="w-full">Sign in</Button>
          </form>

          <div className="mt-10">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Quick demo access</p>
            <div className="mt-3 space-y-2">
              {demos.map((u) => (
                <button key={u.id} onClick={() => login(u.id)} className="group flex w-full items-center gap-3 rounded-lg border bg-card p-3 text-left transition hover:border-primary/50 hover:bg-accent/50">
                  <UserAvatar name={u.name} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{u.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{ROLE_LABEL[u.role]} — {u.team ?? u.department}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:text-primary" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
