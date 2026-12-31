import Link from "next/link";
import Image from "next/image";

const COLS = [
  {
    title: "Shop",
    links: [
      { href: "/shop", label: "All Products" },
      { href: "/shop?category=smartphones", label: "Smartphones" },
      { href: "/shop?category=tablets", label: "Tablets" },
      { href: "/shop?category=wearables", label: "Wearables" },
      { href: "/shop?category=accessories", label: "Accessories" },
    ],
  },
  {
    title: "Phone Care",
    links: [
      { href: "/phone-care", label: "Phone Care Hub" },
      { href: "/services", label: "Repair Services" },
      { href: "/booking", label: "Book Appointment" },
      { href: "/faqs", label: "FAQs" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About CHIPSTORE" },
      { href: "/contact", label: "Contact Us" },
      { href: "/account", label: "Customer Account" },
      { href: "/admin", label: "Staff Portal" },
    ],
  },
  {
    title: "Policies",
    links: [
      { href: "/policies/shipping", label: "Shipping Policy" },
      { href: "/policies/returns", label: "Returns & Refunds" },
      { href: "/policies/privacy", label: "Privacy Policy" },
      { href: "/policies/terms", label: "Terms of Service" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-navy text-white">
      <div className="container-cs py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-6">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/brand/chipstore-mark-transparent.png"
                alt="CHIPSTORE mark"
                width={40}
                height={40}
                className="h-10 w-10 rounded-[var(--radius-sm)] bg-white p-1 object-contain"
              />
              <div>
                <div className="font-display text-xl font-bold tracking-tight">CHIPSTORE</div>
                <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange">
                  Your Tech. Our Priority.
                </div>
              </div>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-steel-400">
              Modern electronics retail and certified Phone Care across Canada. Payments powered by Stripe (CAD). Shipping powered by Shippo.
            </p>
          </div>

          {COLS.map((col) => (
            <div key={col.title}>
              <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-white">
                {col.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-steel-400 transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-steel-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CHIPSTORE. All rights reserved. Sample catalogue prices shown for development.</p>
          <p className="font-medium text-white/80">THE BLUE SIGNAL — Engineered by Team Tekmaan</p>
        </div>
      </div>
    </footer>
  );
}
