import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, NoAccess } from "@/components/hd/badges";
import { useHD } from "@/lib/hd/store";

export const Route = createFileRoute("/_workspace/admin/audit")({
  head: () => ({ meta: [{ title: "Audit Log — HelpDesk Pro" }, { name: "description", content: "Audit Log for HelpDesk Pro." }, { property: "og:title", content: "Audit Log — HelpDesk Pro" }, { property: "og:description", content: "Audit Log for HelpDesk Pro." }] }),
  component: Page,
});

function Page() {
  const { user } = useHD();
  if (user?.role === "employee") return <NoAccess />;
  return <PageHeader title="Audit Log" description="Coming next." />;
}
