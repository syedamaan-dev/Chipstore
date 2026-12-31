/**
 * DEMO SEED DATA — development and client review only.
 *
 * Every catalogue item, service, rate and testimonial below is flagged
 * `is_demo` / `is_placeholder` / `illustrative`. Nothing here is genuine
 * CHIPSTORE business content. The admin dashboard surfaces a "Demo data"
 * banner while any demo rows remain, and docs/PRODUCTION_READINESS.md lists
 * the clean-up step required before launch.
 */
import { randomUUID } from "node:crypto";
import { hashPassword } from "../auth/password";
import type { TableMap, TableName } from "./types";

type Db = { [K in TableName]?: TableMap[K][] };

const now = () => new Date().toISOString();
const id = () => randomUUID();

function stamp<T extends object>(row: T) {
  const t = now();
  return { id: id(), created_at: t, updated_at: t, ...row };
}

export async function buildSeed(): Promise<Db> {
  const db: Db = {};

  /* ---------------- Identity ---------------- */
  const adminPw = process.env.DEMO_ADMIN_PASSWORD || "ChipstoreAdmin!2026";
  const users = [
    { email: "admin@chipstore.local", full_name: "Demo Administrator", role: "admin" as const, pw: adminPw },
    { email: "staff@chipstore.local", full_name: "Demo Staff Member", role: "staff" as const, pw: adminPw },
    { email: "customer@chipstore.local", full_name: "Demo Customer", role: "customer" as const, pw: process.env.DEMO_CUSTOMER_PASSWORD || "Customer!2026" },
  ];
  db.profiles = [];
  db.local_credentials = [];
  for (const u of users) {
    const p = stamp({ email: u.email, full_name: u.full_name, phone: null, role: u.role, is_demo: true });
    db.profiles.push(p);
    db.local_credentials.push(stamp({ user_id: p.id, password_hash: await hashPassword(u.pw) }));
  }
  const customer = db.profiles[2];
  db.addresses = [
    stamp({
      user_id: customer.id, label: "Home (demo)", full_name: "Demo Customer", line1: "100 Example Street", line2: null,
      city: "Toronto", province: "ON", postal_code: "M5V 2T6", country: "CA" as const, phone: null, is_default: true,
    }),
  ];

  /* ---------------- Catalogue ---------------- */
  const cats = [
    ["smartphones", "Smartphones", "Flagship and everyday smartphones.", "/images/campaign/cat-smartphones.jpg"],
    ["accessories", "Accessories", "Cases, charging and everyday essentials.", "/images/campaign/cat-accessories.jpg"],
    ["wearables", "Wearables", "Smartwatches and fitness bands.", "/images/campaign/cat-wearables.jpg"],
    ["tablets", "Tablets", "Tablets for work, study and play.", "/images/campaign/cat-tablets.jpg"],
    ["more-technology", "More Technology", "Audio and smart-home technology.", "/images/campaign/cat-more.jpg"],
  ] as const;
  db.categories = cats.map(([slug, name, description, image_url], i) =>
    stamp({ slug, name, description, image_url, sort_order: i, is_active: true, is_demo: true }),
  );
  const cat = (slug: string) => db.categories!.find((c) => c.slug === slug)!.id;

  type V = { name: string; options: Record<string, string>; price: number; qty: number; compare?: number };
  type P = {
    slug: string; name: string; brand: string; cat: string; short: string; desc: string; featured?: boolean;
    images: [string, string][]; specs: [string, string][]; variants: V[]; weight: number;
  };
  const products: P[] = [
    {
      slug: "signal-one-smartphone", name: "Signal One Smartphone", brand: "Demo Brand", cat: "smartphones", featured: true, weight: 420,
      short: "A refined 6.3-inch smartphone with an all-day battery and triple camera.",
      desc: "DEMO PRODUCT for design review. Replace with an approved catalogue item. A balanced everyday flagship with a bright display, triple-lens camera system and a durable aluminium frame.",
      images: [["/images/products/phone-blue.jpg", "Signal One Smartphone in Blue, rear view"], ["/images/products/phone-midnight.jpg", "Signal One Smartphone in Midnight, front view"], ["/images/products/phone-pair.jpg", "Signal One Smartphone front and back"]],
      specs: [["Display", "6.3-inch OLED (demo spec)"], ["Camera", "Triple-lens rear system"], ["Connector", "USB-C"], ["Network", "5G"]],
      variants: [
        { name: "128 GB · Blue", options: { Storage: "128 GB", Colour: "Blue" }, price: 109900, qty: 12 },
        { name: "256 GB · Blue", options: { Storage: "256 GB", Colour: "Blue" }, price: 124900, qty: 6 },
        { name: "128 GB · Midnight", options: { Storage: "128 GB", Colour: "Midnight" }, price: 109900, qty: 3 },
        { name: "256 GB · Midnight", options: { Storage: "256 GB", Colour: "Midnight" }, price: 124900, qty: 0 },
      ],
    },
    {
      slug: "signal-lite-smartphone", name: "Signal Lite Smartphone", brand: "Demo Brand", cat: "smartphones", weight: 380,
      short: "Essential smartphone performance in a lighter, simpler design.",
      desc: "DEMO PRODUCT for design review. A dependable everyday smartphone focused on battery life and simplicity.",
      images: [["/images/products/phone-midnight.jpg", "Signal Lite Smartphone, front view"], ["/images/products/phone-stand-scene.jpg", "Signal Lite on a charging stand"]],
      specs: [["Display", "6.1-inch (demo spec)"], ["Connector", "USB-C"], ["Network", "5G"]],
      variants: [{ name: "128 GB · Midnight", options: { Storage: "128 GB", Colour: "Midnight" }, price: 64900, qty: 9 }],
    },
    {
      slug: "everyday-silicone-case", name: "Everyday Silicone Case", brand: "Demo Brand", cat: "accessories", featured: true, weight: 60,
      short: "Soft-touch protective case with raised camera edge.",
      desc: "DEMO PRODUCT. Soft-touch silicone exterior, microfibre lining and a raised lip to protect the screen and camera.",
      images: [["/images/products/case-navy.jpg", "Everyday Silicone Case in Navy"], ["/images/products/case-cloud.jpg", "Everyday Silicone Case in Cloud"]],
      specs: [["Material", "Silicone with microfibre lining"], ["Compatibility", "Signal One (demo)"]],
      variants: [
        { name: "Navy", options: { Colour: "Navy" }, price: 3999, qty: 40 },
        { name: "Cloud", options: { Colour: "Cloud" }, price: 3999, qty: 22 },
      ],
    },
    {
      slug: "braided-usb-c-cable", name: "Braided USB-C Cable", brand: "Demo Brand", cat: "accessories", weight: 50,
      short: "Durable braided USB-C to USB-C charging and data cable.",
      desc: "DEMO PRODUCT. A durable braided cable for everyday charging and data transfer.",
      images: [["/images/products/cable-usbc.jpg", "Braided USB-C cable, coiled"]],
      specs: [["Connector", "USB-C to USB-C"], ["Jacket", "Braided"]],
      variants: [
        { name: "1 m", options: { Length: "1 m" }, price: 2499, qty: 60 },
        { name: "2 m", options: { Length: "2 m" }, price: 2999, qty: 35 },
      ],
    },
    {
      slug: "compact-usb-c-charger", name: "Compact USB-C Wall Charger", brand: "Demo Brand", cat: "accessories", featured: true, weight: 90,
      short: "Compact fast wall charger with a single USB-C port.",
      desc: "DEMO PRODUCT. A compact wall charger for phones, earbuds and small tablets.",
      images: [["/images/products/charger-30w.jpg", "Compact white USB-C wall charger"]],
      specs: [["Output", "Demo spec"], ["Port", "1 × USB-C"]],
      variants: [{ name: "White", options: { Colour: "White" }, price: 3499, qty: 28 }],
    },
    {
      slug: "slim-power-bank", name: "Slim Power Bank", brand: "Demo Brand", cat: "accessories", weight: 210,
      short: "Pocketable power bank for a full top-up on the move.",
      desc: "DEMO PRODUCT. A slim power bank finished in navy with USB-C input and output.",
      images: [["/images/products/powerbank.jpg", "Slim navy power bank"]],
      specs: [["Port", "USB-C in/out"], ["Finish", "Navy"]],
      variants: [{ name: "Navy", options: { Colour: "Navy" }, price: 5999, qty: 2 }],
    },
    {
      slug: "signal-sport-smartwatch", name: "Signal Sport Smartwatch", brand: "Demo Brand", cat: "wearables", featured: true, weight: 140,
      short: "Fitness, notifications and health tracking on your wrist.",
      desc: "DEMO PRODUCT. A sporty smartwatch with an aluminium case and a soft sport band.",
      images: [["/images/products/watch-sport.jpg", "Signal Sport Smartwatch with navy band"]],
      specs: [["Case", "Aluminium"], ["Band", "Sport band"], ["Water resistance", "Demo spec"]],
      variants: [
        { name: "41 mm · Navy", options: { Size: "41 mm", Band: "Navy" }, price: 42900, qty: 7 },
        { name: "45 mm · Navy", options: { Size: "45 mm", Band: "Navy" }, price: 45900, qty: 4 },
      ],
    },
    {
      slug: "fit-band", name: "Fit Band", brand: "Demo Brand", cat: "wearables", weight: 80,
      short: "Lightweight activity and sleep tracker.",
      desc: "DEMO PRODUCT. A lightweight fitness band for steps, sleep and heart-rate tracking.",
      images: [["/images/products/band-fit.jpg", "Fit Band activity tracker in slate blue"]],
      specs: [["Display", "AMOLED (demo spec)"], ["Battery", "Multi-day (demo spec)"]],
      variants: [{ name: "Slate Blue", options: { Colour: "Slate Blue" }, price: 12900, qty: 15 }],
    },
    {
      slug: "signal-tab-11", name: "Signal Tab 11", brand: "Demo Brand", cat: "tablets", featured: true, weight: 690,
      short: "An 11-inch tablet with stylus support for work and study.",
      desc: "DEMO PRODUCT. A thin, light 11-inch tablet with stylus support.",
      images: [["/images/products/tablet.jpg", "Signal Tab 11 tablet with stylus on a desk"]],
      specs: [["Display", "11-inch (demo spec)"], ["Stylus", "Supported"], ["Connector", "USB-C"]],
      variants: [
        { name: "64 GB · Silver", options: { Storage: "64 GB", Colour: "Silver" }, price: 52900, qty: 5 },
        { name: "256 GB · Silver", options: { Storage: "256 GB", Colour: "Silver" }, price: 72900, qty: 3 },
      ],
    },
    {
      slug: "studio-wireless-headphones", name: "Studio Wireless Headphones", brand: "Demo Brand", cat: "more-technology", featured: true, weight: 300,
      short: "Over-ear wireless headphones with noise cancellation.",
      desc: "DEMO PRODUCT. Comfortable over-ear headphones with active noise cancellation.",
      images: [["/images/products/headphones.jpg", "Matte white over-ear wireless headphones"]],
      specs: [["Type", "Over-ear"], ["Connectivity", "Bluetooth"]],
      variants: [{ name: "Matte White", options: { Colour: "Matte White" }, price: 34900, qty: 8 }],
    },
    {
      slug: "home-speaker", name: "Home Speaker", brand: "Demo Brand", cat: "more-technology", weight: 700,
      short: "Room-filling sound in a compact fabric design.",
      desc: "DEMO PRODUCT. A compact wireless speaker wrapped in acoustic fabric.",
      images: [["/images/products/speaker.jpg", "Grey-blue fabric wireless speaker"]],
      specs: [["Connectivity", "Bluetooth / Wi-Fi (demo spec)"]],
      variants: [{ name: "Storm Grey", options: { Colour: "Storm Grey" }, price: 17900, qty: 6 }],
    },
    {
      slug: "smart-home-hub", name: "Smart Home Hub", brand: "Demo Brand", cat: "more-technology", weight: 250,
      short: "A small hub to connect and control your smart home.",
      desc: "DEMO PRODUCT. Shown as out of stock to demonstrate availability handling.",
      images: [["/images/products/home-puck.jpg", "White smart home hub with blue light ring"]],
      specs: [["Connectivity", "Wi-Fi (demo spec)"]],
      variants: [{ name: "White", options: { Colour: "White" }, price: 9900, qty: 0 }],
    },
  ];

  db.products = [];
  db.product_variants = [];
  db.product_images = [];
  db.inventory = [];
  products.forEach((p, pi) => {
    const prod = stamp({
      slug: p.slug, name: p.name, brand: p.brand, category_id: cat(p.cat), short_description: p.short, description: p.desc,
      specs: p.specs.map(([label, value]) => ({ label, value })), status: "active" as const, is_featured: Boolean(p.featured),
      is_demo: true, deleted_at: null,
    });
    db.products!.push(prod);
    p.images.forEach(([url, alt], i) => db.product_images!.push(stamp({ product_id: prod.id, url, alt, sort_order: i })));
    p.variants.forEach((v, vi) => {
      const variant = stamp({
        product_id: prod.id, sku: `DEMO-${String(pi + 1).padStart(2, "0")}-${vi + 1}`, name: v.name, options: v.options,
        price_cents: v.price, compare_at_cents: v.compare ?? null, weight_grams: p.weight, is_active: true, sort_order: vi,
      });
      db.product_variants!.push(variant);
      db.inventory!.push(stamp({ variant_id: variant.id, quantity: v.qty, low_stock_threshold: 3 }));
    });
  });

  db.reviews = [];

  /* ---------------- Commerce configuration (DEMO — must be replaced) ---------------- */
  db.shipping_methods = [
    stamp({ name: "Standard shipping (demo rate)", description: "Demo flat rate for testing. Replace with approved carrier rates.", carrier: null, price_cents: 1500, estimated_days: null, provinces: [], kind: "flat" as const, is_active: true, is_demo: true, sort_order: 0 }),
    stamp({ name: "In-store pickup (demo)", description: "Demo pickup option. Enable only once a pickup location is confirmed.", carrier: null, price_cents: 0, estimated_days: null, provinces: [], kind: "pickup" as const, is_active: true, is_demo: true, sort_order: 1 }),
  ];
  // DEMO tax rows so the checkout can be exercised end-to-end. They are flagged
  // is_demo and MUST be reviewed/replaced by the client's accountant before launch.
  const demoTax: [string, string, number][] = [
    ["AB", "GST", 0.05], ["BC", "GST", 0.05], ["BC", "PST", 0.07], ["MB", "GST", 0.05], ["MB", "RST", 0.07],
    ["NB", "HST", 0.15], ["NL", "HST", 0.15], ["NS", "HST", 0.14], ["NT", "GST", 0.05], ["NU", "GST", 0.05],
    ["ON", "HST", 0.13], ["PE", "HST", 0.15], ["QC", "GST", 0.05], ["QC", "QST", 0.09975], ["SK", "GST", 0.05],
    ["SK", "PST", 0.06], ["YT", "GST", 0.05],
  ];
  db.tax_rates = demoTax.map(([province, label, rate]) => stamp({ province, label, rate, is_active: true, is_demo: true }));

  /* ---------------- Phone care (PROPOSED placeholders) ---------------- */
  const scats = [
    ["screen-care", "Screen care", "Assessment and care for cracked or unresponsive displays.", "/images/campaign/cat-phonecare.jpg"],
    ["battery-care", "Battery care", "Battery health checks and replacement assessments.", "/images/campaign/care-booking.jpg"],
    ["diagnostics", "Device diagnostics", "A structured check to understand what is wrong.", "/images/campaign/care-editorial.jpg"],
    ["charging-port", "Charging-port care", "Cleaning and assessment of charging connections.", "/images/campaign/cat-phonecare.jpg"],
  ] as const;
  db.service_categories = scats.map(([slug, name, description, image_url], i) => stamp({ slug, name, description, image_url, sort_order: i, is_active: true }));
  db.services = scats.map(([slug, name, description, image_url], i) =>
    stamp({
      slug: `${slug}-assessment`, category_id: db.service_categories![i].id, name: `${name} assessment`, summary: description,
      description: `PROPOSED SERVICE — placeholder pending business confirmation. ${description} A CHIPSTORE technician reviews your device and provides a clear quote before any work begins.`,
      price_note: "Quote provided after assessment", price_from_cents: null, duration_minutes: null, brand_ids: [], image_url,
      is_active: true, is_demo: true, sort_order: i,
    }),
  );

  const brands: [string, string, string[]][] = [
    ["apple", "Apple", ["iPhone 16 Pro", "iPhone 16", "iPhone 15", "iPhone 14", "iPhone 13"]],
    ["samsung", "Samsung", ["Galaxy S25", "Galaxy S24", "Galaxy A55", "Galaxy Z Flip6"]],
    ["google", "Google", ["Pixel 9", "Pixel 8", "Pixel 8a"]],
  ];
  db.device_brands = [];
  db.device_models = [];
  brands.forEach(([slug, name, models], bi) => {
    const b = stamp({ slug, name, sort_order: bi, is_active: true });
    db.device_brands!.push(b);
    models.forEach((m, mi) =>
      db.device_models!.push(stamp({ brand_id: b.id, slug: m.toLowerCase().replace(/[^a-z0-9]+/g, "-"), name: m, sort_order: mi, is_active: true })),
    );
  });
  // No availability slots are seeded: appointment times must be published by staff.
  db.availability_slots = [];

  /* ---------------- Content (placeholders awaiting client copy) ---------------- */
  const pending = (what: string) =>
    `## Content pending client approval\n\nThis ${what} has not yet been supplied by CHIPSTORE. An authorised administrator can publish the approved wording from **Admin → Policies / Website content**.\n\nUntil then, please contact the store directly for current information.`;
  db.content_pages = [
    ["about", "About CHIPSTORE", "Your Tech. Our Priority.", `## Who we are\n\nCHIPSTORE is a Canadian mobile retail and phone-care business. Our promise is simple: **Your Tech. Our Priority.**\n\n${pending("company history section")}`],
    ["shipping-policy", "Shipping policy", null, pending("shipping policy")],
    ["returns-policy", "Returns policy", null, pending("returns policy")],
    ["privacy-policy", "Privacy policy", null, pending("privacy policy")],
    ["terms", "Terms & conditions", null, pending("terms and conditions document")],
  ].map(([slug, title, summary, body]) => stamp({ slug: slug!, title: title!, summary, body: body!, is_published: true, is_placeholder: true, updated_by: null }));

  db.faqs = [
    ["How do I book phone care?", "Choose Phone Care → Book a service, select your device and describe the issue. If online appointment times are published you can pick one; otherwise submit an enquiry and the team will contact you.", "Phone care"],
    ["How is my order total calculated?", "Prices are in Canadian dollars. Shipping and applicable taxes are calculated at checkout from the store's configured rates for your province or territory.", "Orders"],
    ["Which payment methods are accepted?", "Online payments are processed by Stripe and PayPal when enabled by the store. Card details are never stored by CHIPSTORE.", "Payments"],
    ["Can I track my order?", "Yes. Sign in and open Account → Orders. Tracking details appear once the carrier provides them.", "Orders"],
  ].map(([question, answer, topic], i) => stamp({ question: question!, answer: answer!, topic, sort_order: i, is_published: true }));

  db.site_settings = [
    ["announcement", { enabled: true, text: "Proudly Canadian · Technology for a better tomorrow", href: null }],
    ["business", { legal_name: null, email: null, phone: null, address: null, hours: null, note: "Business contact details pending client confirmation." }],
    ["homepage", {
      hero_title_1: "Your Tech.", hero_title_2: "Our Priority.",
      hero_text: "Discover the products you love and the phone care experience you deserve.",
      care_title: "Your Phone Deserves Better Care.",
      care_text: "Professional, transparent phone care from a team that treats your device like its own.",
    }],
    ["testimonials", {
      enabled: true, illustrative: true,
      items: [
        { quote: "Illustrative example: upgrading my phone was simple and the team explained every option clearly.", author: "Illustrative customer", location: "Example only" },
        { quote: "Illustrative example: I booked a screen assessment online and knew exactly what to expect.", author: "Illustrative customer", location: "Example only" },
        { quote: "Illustrative example: friendly service and a clean, easy checkout.", author: "Illustrative customer", location: "Example only" },
      ],
    }],
    ["newsletter", { enabled: false }],
  ].map(([key, value]) => stamp({ key: key as string, value, updated_by: null }));

  db.carts = []; db.cart_items = []; db.orders = []; db.order_items = []; db.payments = []; db.payment_events = [];
  db.refunds = []; db.shipments = []; db.shipment_events = []; db.service_bookings = []; db.booking_status_history = [];
  db.support_requests = []; db.audit_logs = []; db.email_outbox = [];
  return db;
}
