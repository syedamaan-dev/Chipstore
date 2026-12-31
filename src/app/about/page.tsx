import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AboutPage() {
  return (
    <div className="container-cs py-12">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="eyebrow">About CHIPSTORE</p>
          <h1 className="mt-2 font-display text-4xl font-bold text-navy">Technology, Simplified.</h1>
          <p className="mt-4 text-base leading-7 text-slate">
            CHIPSTORE brings together flagship electronics retail and dependable Phone Care under one clear promise: <strong>Your Tech. Our Priority.</strong>
          </p>
          <p className="mt-4 text-sm leading-7 text-slate">
            Built on The Blue Signal design system by Team Tekmaan, this platform pairs a modern Next.js storefront with Supabase (PostgreSQL + Auth + RLS), Stripe CAD payments, and Shippo Canadian shipping.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop"><Button variant="primary">Shop Catalogue</Button></Link>
            <Link href="/phone-care"><Button variant="care">Phone Care</Button></Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] border border-steel">
          <Image src="/images/campaign/store-interior.jpg" alt="CHIPSTORE store interior" fill className="object-cover" />
        </div>
      </div>
    </div>
  );
}
