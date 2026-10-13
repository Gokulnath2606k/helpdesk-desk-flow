import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bell, BookOpen, ChevronRight, ClipboardList, FileClock, Headset, LayoutDashboard, LogOut, Plus, Search, Settings2, Users, BarChart3, Inbox, RotateCcw, Repeat } from "lucide-react";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useHD } from "@/lib/hd/store";
import { ROLE_LABEL } from "@/lib/hd/rules";
import { DEMO_IDS } from "@/lib/hd/seed";
import { UserAvatar } from "@/components/hd/badges";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_workspace")({
  component: WorkspaceLayout,
});

type NavItem = { title: string; url: string; icon: typeof LayoutDashboard; exact?: boolean };

function navFor(role: string): { label: string; items: NavItem[] }[] {
  const main: NavItem[] = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: role === "employee" ? "My Tickets" : "All Tickets", url: "/tickets", icon: role === "employee" ? ClipboardList : Inbox, exact: true },
    { title: "New Ticket", url: "/tickets/new", icon: Plus },
    { title: "Knowledge Base", url: "/kb", icon: BookOpen },
  ];
  const groups = [{ label: "Workspace", items: main }];
  if (role === "admin")
    groups.push({
      label: "Administration",
      items: [
        { title: "Reports", url: "/reports", icon: BarChart3 },
        { title: "Users & Roles", url: "/admin/users", icon: Users },
        { title: "Configuration", url: "/admin/settings", icon: Settings2 },
        { title: "Audit Log", url: "/admin/audit", icon: FileClock },
      ],
    });
  if (role === "agent") groups.push({ label: "Insights", items: [{ title: "Reports", url: "/reports", icon: BarChart3 }] });
  return groups;
}

const CRUMB: Record<string, string> = { dashboard: "Dashboard", tickets: "Tickets", new: "New Ticket", kb: "Knowledge Base", admin: "Administration", users: "Users & Roles", settings: "Configuration", audit: "Audit Log", reports: "Reports" };

function WorkspaceLayout() {
  const { ready, user, logout, login, state, markRead, resetDemo } = useHD();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const [notifOpen, setNotifOpen] = useState(false);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (ready && !user) navigate({ to: "/" });
  }, [ready, user, navigate]);

  if (!ready || !user) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Loading workspace…</div>;
  }

  const notifs = state.notifications.filter((n) => n.userId === user.id);
  const unread = notifs.filter((n) => !n.read).length;
  const segments = pathname.split("/").filter(Boolean);

  const isActive = (item: NavItem) => (item.exact ? pathname === item.url : pathname === item.url || (pathname.startsWith(item.url + "/") && item.url !== "/tickets"));

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <div className="flex items-center gap-2 px-1 py-1.5">
              <span className="rounded-md bg-sidebar-primary p-1.5 text-sidebar-primary-foreground"><Headset className="h-4 w-4" /></span>
              <div className="leading-tight group-data-[collapsible=icon]:hidden">
                <p className="text-sm font-semibold text-sidebar-accent-foreground">HelpDesk Pro</p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-sidebar-foreground/60">{state.settings.companyName}</p>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            {navFor(user.role).map((g) => (
              <SidebarGroup key={g.label}>
                <SidebarGroupLabel>{g.label}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {g.items.map((item) => (
                      <SidebarMenuItem key={item.url}>
                        <SidebarMenuButton asChild isActive={isActive(item)} tooltip={item.title}>
                          <Link to={item.url}>
                            <item.icon className="h-4 w-4" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>
          <SidebarFooter>
            <div className="flex items-center gap-2 rounded-md bg-sidebar-accent p-2 group-data-[collapsible=icon]:hidden">
              <UserAvatar name={user.name} className="bg-sidebar-primary text-sidebar-primary-foreground" />
              <div className="min-w-0 text-xs">
                <p className="truncate font-medium text-sidebar-accent-foreground">{user.name}</p>
                <p className="truncate text-sidebar-foreground/70">{ROLE_LABEL[user.role]}</p>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-card/95 px-3 backdrop-blur sm:px-4">
            <SidebarTrigger />
            <form
              className="relative hidden max-w-md flex-1 md:block"
              onSubmit={(e) => {
                e.preventDefault();
                navigate({ to: "/tickets", search: { q } as never });
              }}
            >
              <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search tickets by ID, subject, requester…" className="h-9 pl-8" />
            </form>
            <div className="ml-auto flex items-center gap-2">
              <Button size="sm" asChild>
                <Link to="/tickets/new"><Plus className="h-4 w-4" /><span className="hidden sm:inline">New Ticket</span></Link>
              </Button>
              <Button variant="ghost" size="icon" className="relative" onClick={() => setNotifOpen(true)} aria-label="Notifications">
                <Bell className="h-5 w-5" />
                {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">{unread}</span>}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-2 rounded-md p-1 hover:bg-accent">
                  <UserAvatar name={user.name} />
                  <div className="hidden text-left leading-tight lg:block">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-[11px] text-muted-foreground">{ROLE_LABEL[user.role]}</p>
                  </div>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <DropdownMenuLabel>
                    <p>{user.name}</p>
                    <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
                    <p className="mt-1 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[11px] text-primary">{ROLE_LABEL[user.role]} · {user.team ?? user.department}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Switch demo user</DropdownMenuLabel>
                  {[DEMO_IDS.employee, DEMO_IDS.agent, DEMO_IDS.admin].map((id) => {
                    const u = state.users.find((x) => x.id === id)!;
                    return (
                      <DropdownMenuItem key={id} disabled={id === user.id} onClick={() => { login(id); navigate({ to: "/dashboard" }); }}>
                        <Repeat className="h-4 w-4" /> {u.name} <span className="ml-auto text-[11px] text-muted-foreground">{ROLE_LABEL[u.role].split(" ").pop()}</span>
                      </DropdownMenuItem>
                    );
                  })}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={resetDemo}><RotateCcw className="h-4 w-4" /> Reset demo data</DropdownMenuItem>
                  <DropdownMenuItem onClick={logout}><LogOut className="h-4 w-4" /> Log out</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-xs text-muted-foreground">
              <Link to="/dashboard" className="hover:text-foreground">Home</Link>
              {segments.map((s, i) => (
                <span key={i} className="flex items-center gap-1">
                  <ChevronRight className="h-3 w-3" />
                  <span className={cn(i === segments.length - 1 && "font-medium text-foreground", /^HD-/.test(s) && "font-mono")}>{CRUMB[s] ?? decodeURIComponent(s)}</span>
                </span>
              ))}
            </nav>
            <Outlet />
          </main>
        </div>
      </div>

      <Sheet open={notifOpen} onOpenChange={setNotifOpen}>
        <SheetContent className="w-full sm:max-w-md">
          <SheetHeader className="flex-row items-center justify-between space-y-0 pr-8">
            <SheetTitle>Notifications</SheetTitle>
            {unread > 0 && <Button variant="ghost" size="sm" onClick={() => markRead()}>Mark all read</Button>}
          </SheetHeader>
          <div className="mt-2 divide-y overflow-y-auto px-4">
            {notifs.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">You're all caught up.</p>}
            {notifs.map((n) => (
              <button
                key={n.id}
                className="flex w-full gap-3 py-3 text-left hover:bg-accent/40"
                onClick={() => {
                  markRead(n.id);
                  if (n.ticketId) {
                    setNotifOpen(false);
                    navigate({ to: "/tickets/$ticketId", params: { ticketId: n.ticketId } });
                  }
                }}
              >
                <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.read ? "bg-transparent" : "bg-primary")} />
                <div>
                  <p className={cn("text-sm", !n.read && "font-medium")}>{n.text}</p>
                  <p className="text-xs text-muted-foreground">{formatDistanceToNow(n.at, { addSuffix: true })}</p>
                </div>
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </SidebarProvider>
  );
}
