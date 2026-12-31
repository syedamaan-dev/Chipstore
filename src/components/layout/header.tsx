"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/cart-context";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/shop?category=smartphones", label: "Smartphones" },
  { href: "/shop?category=tablets", label: "Tablets" },
  { href: "/shop?category=wearables", label: "Wearables" },
  { href: "/phone-care", label: "Phone Care" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
];

export function Header() {
  const { cart, openDrawer } = useCart();
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const router = useRouter();

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : "/shop");
    setSearchOpen(false);
    setMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-steel bg-white/95 backdrop-blur-md">
      {/* Top signal bar */}
      <div className="bg-navy text-white">
        <div className="container-cs flex h-8 items-center justify-between text-[11px] font-medium tracking-wide">
          <span className="truncate">THE BLUE SIGNAL — TECHNOLOGY, SIMPLIFIED.</span>
          <div className="hidden items-center gap-4 sm:flex">
            <Link href="/booking" className="text-orange hover:underline">Book Phone Care</Link>
            <Link href="/contact" className="hover:underline">Support</Link>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="container-cs flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="CHIPSTORE Home">
          <Image
            src="/brand/chipstore-mark-transparent.png"
            alt=""
            width={34}
            height={34}
            className="h-8 w-8 object-contain"
            priority
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-navy">CHIPSTORE</span>
            <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-signal">
              Your Tech. Our Priority.
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-ink transition-colors hover:text-signal"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setSearchOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-navy hover:bg-cloud"
            aria-label="Toggle search"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
          </button>

          <Link
            href="/account"
            className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-navy hover:bg-cloud"
            aria-label="Customer account"
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
            </svg>
          </Link>

          <button
            onClick={openDrawer}
            className="relative flex h-10 items-center gap-2 rounded-[var(--radius-md)] border border-steel bg-white px-3 text-sm font-medium text-navy transition-colors hover:border-signal hover:text-signal"
            aria-label={`Open cart with ${cart.item_count} items`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            <span className="hidden sm:inline">Cart</span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-signal px-1.5 text-[11px] font-bold text-white">
              {cart.item_count}
            </span>
          </button>

          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-navy hover:bg-cloud lg:hidden"
            aria-label="Toggle mobile menu"
            aria-expanded={menuOpen}
          >
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              {menuOpen ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
            </svg>
          </button>
        </div>
      </div>

      {/* Expandable Search */}
      {searchOpen && (
        <div className="border-t border-steel bg-cloud py-3">
          <form onSubmit={onSearch} className="container-cs flex items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search smartphones, tablets, chargers, cases, audio..."
              className="h-11 flex-1 rounded-[var(--radius-md)] border border-steel bg-white px-4 text-sm text-ink placeholder:text-slate/70 focus:border-signal"
              autoFocus
            />
            <button
              type="submit"
              className="h-11 rounded-[var(--radius-md)] bg-signal px-5 text-sm font-semibold text-white hover:bg-signal-800"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Mobile Nav */}
      {menuOpen && (
        <nav className="border-t border-steel bg-white lg:hidden" aria-label="Mobile navigation">
          <div className="container-cs flex flex-col py-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-steel/60 py-3 text-sm font-medium text-ink hover:text-signal"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 flex flex-wrap gap-2 pb-1">
              <Link
                href="/booking"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-[var(--radius-md)] bg-care px-4 text-sm font-medium text-white"
              >
                Book Repair
              </Link>
              <Link
                href="/account"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 flex-1 items-center justify-center rounded-[var(--radius-md)] border border-steel px-4 text-sm font-medium text-navy"
              >
                Account
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
