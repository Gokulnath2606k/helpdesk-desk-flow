import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ThumbsDown, ThumbsUp } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useHD } from "@/lib/hd/store";
import { toast } from "sonner";

export const Route = createFileRoute("/_workspace/kb/$articleId")({
  head: () => ({
    meta: [
      { title: "Article — HelpDesk Pro Knowledge Base" },
      { name: "description", content: "Step-by-step IT self-service guide." },
      { property: "og:title", content: "Knowledge Base Article — HelpDesk Pro" },
      { property: "og:description", content: "Step-by-step IT self-service guide." },
    ],
  }),
  component: Article,
});

function Article() {
  const { articleId } = Route.useParams();
  const { state, update } = useHD();
  const [voted, setVoted] = useState<null | boolean>(null);
  const a = state.articles.find((x) => x.id === articleId);

  useEffect(() => {
    update((s) => ({ ...s, articles: s.articles.map((x) => (x.id === articleId ? { ...x, views: x.views + 1 } : x)) }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articleId]);

  if (!a) return <p className="text-muted-foreground">Article not found.</p>;

  const vote = (helpful: boolean) => {
    setVoted(helpful);
    update((s) => ({ ...s, articles: s.articles.map((x) => (x.id === a.id ? { ...x, helpful: x.helpful + (helpful ? 1 : 0), notHelpful: x.notHelpful + (helpful ? 0 : 1) } : x)) }));
    toast.success("Thanks for your feedback");
  };

  const related = state.articles.filter((x) => x.topic === a.topic && x.id !== a.id).slice(0, 3);

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/kb" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Knowledge base</Link>
      <article className="rounded-lg border bg-card p-6 sm:p-8">
        <span className="font-mono text-[11px] uppercase tracking-wider text-primary">{a.topic}</span>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">{a.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Updated {format(a.updatedAt, "PP")} · {a.views.toLocaleString()} views</p>
        <p className="mt-6 text-muted-foreground">{a.summary}</p>
        <ol className="mt-6 space-y-4">
          {a.body.map((step, i) => (
            <li key={i} className="flex gap-4">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 font-mono text-xs font-semibold text-primary">{i + 1}</span>
              <p className="pt-0.5 text-sm leading-relaxed">{step}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 rounded-lg bg-muted/60 p-5">
          {voted === null ? (
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-medium">Did this solve your issue?</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => vote(true)}><ThumbsUp className="h-4 w-4" />Yes</Button>
                <Button variant="outline" size="sm" onClick={() => vote(false)}><ThumbsDown className="h-4 w-4" />No</Button>
              </div>
            </div>
          ) : voted ? (
            <p className="text-sm">Glad it helped! No ticket needed.</p>
          ) : (
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm">Sorry about that. Our support team can help.</p>
              <Button size="sm" asChild><Link to="/tickets/new" search={{ title: a.title }}>Create a ticket</Link></Button>
            </div>
          )}
        </div>
      </article>
      {related.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-semibold">Related articles</h2>
          <div className="mt-2 divide-y rounded-lg border bg-card">
            {related.map((r) => <Link key={r.id} to="/kb/$articleId" params={{ articleId: r.id }} className="block px-4 py-3 text-sm hover:bg-muted/50">{r.title}</Link>)}
          </div>
        </div>
      )}
    </div>
  );
}
