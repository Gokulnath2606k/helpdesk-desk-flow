import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, NoAccess } from "@/components/hd/badges";
import { useHD } from "@/lib/hd/store";

export const Route = createFileRoute("/_workspace/admin/users")({
  head: () => ({ meta: [{ title: "Users & Roles — HelpDesk Pro" }, { name: "description", content: "Users & Roles for HelpDesk Pro." }, { property: "og:title", content: "Users & Roles — HelpDesk Pro" }, { property: "og:description", content: "Users & Roles for HelpDesk Pro." }] }),
  component: Page,
});

function Page() {
  const { user } = useHD();
  if (user?.role === "employee") return <NoAccess />;
  return <PageHeader title="Users & Roles" description="Coming next." />;
}
