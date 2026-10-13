import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, NoAccess } from "@/components/hd/badges";
import { useHD } from "@/lib/hd/store";

export const Route = createFileRoute("/_workspace/admin/settings")({
  head: () => ({ meta: [{ title: "Configuration — HelpDesk Pro" }, { name: "description", content: "Configuration for HelpDesk Pro." }, { property: "og:title", content: "Configuration — HelpDesk Pro" }, { property: "og:description", content: "Configuration for HelpDesk Pro." }] }),
  component: Page,
});

function Page() {
  const { user } = useHD();
  if (user?.role === "employee") return <NoAccess />;
  return <PageHeader title="Configuration" description="Coming next." />;
}
