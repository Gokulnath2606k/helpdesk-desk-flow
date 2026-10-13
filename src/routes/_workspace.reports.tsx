import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, NoAccess } from "@/components/hd/badges";
import { useHD } from "@/lib/hd/store";

export const Route = createFileRoute("/_workspace/reports")({
  head: () => ({ meta: [{ title: "Reports — HelpDesk Pro" }, { name: "description", content: "Reports for HelpDesk Pro." }, { property: "og:title", content: "Reports — HelpDesk Pro" }, { property: "og:description", content: "Reports for HelpDesk Pro." }] }),
  component: Page,
});

function Page() {
  const { user } = useHD();
  if (user?.role === "employee") return <NoAccess />;
  return <PageHeader title="Reports" description="Coming next." />;
}
