/**
 * CHIPSTORE domain row types.
 * Column names mirror the PostgreSQL schema in supabase/migrations exactly,
 * so the same objects flow through the local (dev) and Supabase drivers.
 */

export type UUID = string;
export type ISODate = string;

export type Role = "customer" | "staff" | "admin" | "technician";

export interface Profile {
  id: UUID;
  email: string;
  full_name: string | null;
  phone: string | null;
  role: Role;
  is_demo: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Address {
  id: UUID;
  user_id: UUID;
  label: string | null;
  full_name: string;
  line1: string;
  line2: string | null;
  city: string;
  province: string;
  postal_code: string;
  country: "CA";
  phone: string | null;
  is_default: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Category {
  id: UUID;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  is_demo: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export type ProductStatus = "draft" | "active" | "archived";

export interface SpecRow {
  label: string;
  value: string;
}

export interface Product {
  id: UUID;
  slug: string;
  name: string;
  brand: string | null;
  category_id: UUID | null;
  short_description: string | null;
  description: string | null;
  specs: SpecRow[];
  status: ProductStatus;
  is_featured: boolean;
  is_demo: boolean;
  created_at: ISODate;
  updated_at: ISODate;
  deleted_at: ISODate | null;
}

export interface ProductVariant {
  id: UUID;
  product_id: UUID;
  sku: string;
  name: string;
  options: Record<string, string>;
  price_cents: number;
  compare_at_cents: number | null;
  weight_grams: number | null;
  is_active: boolean;
  sort_order: number;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface ProductImage {
  id: UUID;
  product_id: UUID;
  url: string;
  alt: string;
  sort_order: number;
  created_at: ISODate;
}

export interface Inventory {
  id: UUID;
  variant_id: UUID;
  quantity: number;
  low_stock_threshold: number;
  updated_at: ISODate;
  created_at: ISODate;
}

export interface Cart {
  id: UUID;
  user_id: UUID | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface CartItem {
  id: UUID;
  cart_id: UUID;
  variant_id: UUID;
  quantity: number;
  created_at: ISODate;
  updated_at: ISODate;
}

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "fulfilled"
  | "cancelled"
  | "refunded"
  | "partially_refunded";

export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "processing"
  | "paid"
  | "failed"
  | "cancelled"
  | "refunded"
  | "partially_refunded";

export type FulfillmentStatus =
  | "unfulfilled"
  | "label_created"
  | "shipped"
  | "delivered"
  | "returned"
  | "ready_for_pickup"
  | "picked_up";

export interface ShippingAddress {
  full_name: string;
  line1: string;
  line2?: string | null;
  city: string;
  province: string;
  postal_code: string;
  country: "CA";
  phone?: string | null;
}

export interface TaxLine {
  label: string;
  rate: number;
  amount_cents: number;
  is_demo: boolean;
}

export interface ShippingSelection {
  provider: string;
  method_id: string;
  name: string;
  carrier: string | null;
  amount_cents: number;
  estimated_days: string | null;
  is_demo: boolean;
}

export interface Order {
  id: UUID;
  order_number: string;
  user_id: UUID | null;
  email: string;
  customer_name: string;
  phone: string | null;
  shipping_address: ShippingAddress;
  status: OrderStatus;
  payment_status: PaymentStatus;
  fulfillment_status: FulfillmentStatus;
  currency: "CAD";
  subtotal_cents: number;
  shipping_cents: number;
  tax_cents: number;
  total_cents: number;
  tax_breakdown: TaxLine[];
  shipping_method: ShippingSelection | null;
  payment_provider: PaymentProviderId | null;
  uses_demo_config: boolean;
  access_token: string;
  idempotency_key: string | null;
  notes: string | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface OrderItem {
  id: UUID;
  order_id: UUID;
  product_id: UUID | null;
  variant_id: UUID | null;
  product_name: string;
  variant_name: string;
  sku: string;
  image_url: string | null;
  unit_price_cents: number;
  quantity: number;
  line_total_cents: number;
  created_at: ISODate;
}

export type PaymentProviderId = "stripe";

export interface Payment {
  id: UUID;
  order_id: UUID;
  provider: PaymentProviderId;
  provider_ref: string | null;
  /** Stripe PaymentIntent id / PayPal capture id — used for refunds. */
  provider_capture_ref: string | null;
  status: PaymentStatus;
  amount_cents: number;
  currency: "CAD";
  failure_reason: string | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface PaymentEvent {
  id: UUID;
  provider: PaymentProviderId;
  event_id: string;
  event_type: string;
  payment_id: UUID | null;
  payload: unknown;
  processed_at: ISODate | null;
  created_at: ISODate;
}

export interface Refund {
  id: UUID;
  payment_id: UUID;
  order_id: UUID;
  amount_cents: number;
  reason: string | null;
  status: "pending" | "succeeded" | "failed";
  provider_ref: string | null;
  created_by: UUID | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface ShippingMethod {
  id: UUID;
  name: string;
  description: string | null;
  carrier: string | null;
  price_cents: number;
  estimated_days: string | null;
  provinces: string[];
  kind: "flat" | "pickup";
  is_active: boolean;
  is_demo: boolean;
  sort_order: number;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface TaxRate {
  id: UUID;
  province: string;
  label: string;
  rate: number;
  is_active: boolean;
  is_demo: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export type ShipmentStatus =
  | "pending"
  | "label_created"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "exception"
  | "returned"
  | "cancelled";

export interface Shipment {
  id: UUID;
  order_id: UUID;
  provider: string;
  carrier: string | null;
  service: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  label_url: string | null;
  provider_ref: string | null;
  status: ShipmentStatus;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface ShipmentEvent {
  id: UUID;
  shipment_id: UUID;
  status: ShipmentStatus;
  description: string | null;
  location: string | null;
  occurred_at: ISODate;
  source: "provider" | "admin";
  created_at: ISODate;
}

export interface ServiceCategory {
  id: UUID;
  slug: string;
  name: string;
  description: string | null;
  image_url: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Service {
  id: UUID;
  slug: string;
  category_id: UUID | null;
  name: string;
  summary: string | null;
  description: string | null;
  price_note: string | null;
  price_from_cents: number | null;
  duration_minutes: number | null;
  brand_ids: UUID[];
  image_url: string | null;
  is_active: boolean;
  is_demo: boolean;
  sort_order: number;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface DeviceBrand {
  id: UUID;
  slug: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface DeviceModel {
  id: UUID;
  brand_id: UUID;
  slug: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface AvailabilitySlot {
  id: UUID;
  starts_at: ISODate;
  ends_at: ISODate;
  capacity: number;
  is_active: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export type BookingStatus = "requested" | "confirmed" | "in_progress" | "completed" | "cancelled";

export interface ServiceBooking {
  id: UUID;
  reference: string;
  user_id: UUID | null;
  service_id: UUID;
  brand_id: UUID | null;
  model_id: UUID | null;
  device_other: string | null;
  issue_description: string;
  mode: "appointment" | "enquiry";
  slot_id: UUID | null;
  customer_name: string;
  email: string;
  phone: string | null;
  preferred_contact: "email" | "phone";
  status: BookingStatus;
  admin_notes: string | null;
  access_token: string;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface BookingStatusHistory {
  id: UUID;
  booking_id: UUID;
  status: BookingStatus;
  note: string | null;
  changed_by: UUID | null;
  created_at: ISODate;
}

export interface Review {
  id: UUID;
  product_id: UUID;
  user_id: UUID | null;
  author_name: string;
  rating: number;
  title: string | null;
  body: string;
  status: "pending" | "approved" | "rejected";
  is_demo: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface SupportRequest {
  id: UUID;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "new" | "in_progress" | "closed";
  created_at: ISODate;
  updated_at: ISODate;
}

export interface ContentPage {
  id: UUID;
  slug: string;
  title: string;
  summary: string | null;
  body: string;
  is_published: boolean;
  is_placeholder: boolean;
  updated_by: UUID | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface Faq {
  id: UUID;
  question: string;
  answer: string;
  topic: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface SiteSetting {
  id: UUID;
  key: string;
  value: unknown;
  updated_by: UUID | null;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface AuditLog {
  id: UUID;
  actor_id: UUID | null;
  actor_email: string | null;
  action: string;
  entity: string;
  entity_id: string | null;
  details: unknown;
  created_at: ISODate;
}

export interface EmailOutbox {
  id: UUID;
  to_email: string;
  subject: string;
  template: string;
  payload: unknown;
  status: "queued" | "sent" | "failed" | "logged";
  provider_ref: string | null;
  error: string | null;
  created_at: ISODate;
  updated_at: ISODate;
}

/** Local-driver only. In Supabase mode credentials live in auth.users. */
export interface LocalCredential {
  id: UUID;
  user_id: UUID;
  password_hash: string;
  created_at: ISODate;
  updated_at: ISODate;
}

export interface TableMap {
  profiles: Profile;
  addresses: Address;
  categories: Category;
  products: Product;
  product_variants: ProductVariant;
  product_images: ProductImage;
  inventory: Inventory;
  carts: Cart;
  cart_items: CartItem;
  orders: Order;
  order_items: OrderItem;
  payments: Payment;
  payment_events: PaymentEvent;
  refunds: Refund;
  shipping_methods: ShippingMethod;
  tax_rates: TaxRate;
  shipments: Shipment;
  shipment_events: ShipmentEvent;
  service_categories: ServiceCategory;
  services: Service;
  device_brands: DeviceBrand;
  device_models: DeviceModel;
  availability_slots: AvailabilitySlot;
  service_bookings: ServiceBooking;
  booking_status_history: BookingStatusHistory;
  reviews: Review;
  support_requests: SupportRequest;
  content_pages: ContentPage;
  faqs: Faq;
  site_settings: SiteSetting;
  audit_logs: AuditLog;
  email_outbox: EmailOutbox;
  local_credentials: LocalCredential;
}

export type TableName = keyof TableMap;
