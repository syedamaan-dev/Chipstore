import Link from "next/link";
import Image from "next/image";
import { formatCAD } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { ProductView } from "@/server/services/catalogue";

export function ProductCard({ product }: { product: ProductView }) {
  const image = product.images[0];
  const priceLabel =
    product.min_price_cents === product.max_price_cents
      ? formatCAD(product.min_price_cents)
      : `From ${formatCAD(product.min_price_cents)}`;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-steel bg-white transition-all hover:border-signal/60 hover:shadow-[var(--shadow-lift)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cloud">
        {image ? (
          <Image
            src={image.url}
            alt={image.alt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-slate">No image</div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.is_demo && <Badge tone="orange">Sample</Badge>}
          {!product.in_stock && <Badge tone="danger">Out of stock</Badge>}
          {product.in_stock && product.low_stock && <Badge tone="warning">Low stock</Badge>}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate">
          <span>{product.category?.name ?? "Electronics"}</span>
          {product.brand && <span className="text-signal">{product.brand}</span>}
        </div>
        <h3 className="mt-1.5 font-display text-base font-semibold text-navy line-clamp-2 group-hover:text-signal">
          {product.name}
        </h3>
        {product.short_description && (
          <p className="mt-1 text-xs leading-5 text-slate line-clamp-2">{product.short_description}</p>
        )}
        <div className="mt-auto flex items-baseline justify-between pt-4">
          <span className="font-display text-base font-bold text-navy">{priceLabel}</span>
          <span className="text-xs font-medium text-signal group-hover:underline">View →</span>
        </div>
      </div>
    </Link>
  );
}
