import { db } from "@/server/db";

export const dynamic = "force-dynamic";

export default async function FaqsPage() {
  const faqs = await db().select("faqs", { where: { is_published: true }, order: [{ column: "sort_order" }] });

  return (
    <div className="container-cs max-w-3xl py-12">
      <p className="eyebrow">Help Centre</p>
      <h1 className="mt-1 font-display text-3xl font-bold text-navy sm:text-4xl">Frequently Asked Questions</h1>
      <div className="mt-8 space-y-4">
        {faqs.map((faq) => (
          <details key={faq.id} className="group rounded-[var(--radius-md)] border border-steel bg-white p-5">
            <summary className="cursor-pointer font-display text-base font-semibold text-navy">
              {faq.question}
            </summary>
            <p className="mt-3 text-sm leading-7 text-slate">{faq.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
