import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await db().first("content_pages", { slug, is_published: true });
  if (!page) notFound();

  return (
    <div className="container-cs max-w-3xl py-12">
      <Link href="/" className="text-xs font-semibold text-signal hover:underline">← Back to Home</Link>
      <div className="mt-4 rounded-[var(--radius-lg)] border border-steel bg-white p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="signal">Policy</Badge>
          {page.is_placeholder && <Badge tone="orange">Draft / Placeholder</Badge>}
        </div>
        <h1 className="mt-3 font-display text-3xl font-bold text-navy">{page.title}</h1>
        {page.summary && <p className="mt-2 text-base text-slate">{page.summary}</p>}
        <div className="prose-cs mt-6 whitespace-pre-line">{page.body}</div>
      </div>
    </div>
  );
}
