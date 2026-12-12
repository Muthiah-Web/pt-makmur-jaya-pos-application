// DDL idempoten (CREATE TABLE IF NOT EXISTS) yang setara dengan src/db/schema.ts.
// Dipakai agar aplikasi dapat bootstrap sendiri di Neon/PostgreSQL maupun mode demo (in-memory).
// Alternatif resmi: jalankan `npx drizzle-kit push` terhadap DATABASE_URL.

export const DDL = `
CREATE TABLE IF NOT EXISTS "users" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "username" text NOT NULL,
  "email" text NOT NULL,
  "password_hash" text NOT NULL,
  "role" text DEFAULT 'kasir' NOT NULL,
  "shift" text DEFAULT 'Pagi' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "last_login_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "users_username_unique" UNIQUE("username"),
  CONSTRAINT "users_email_unique" UNIQUE("email")
);
CREATE TABLE IF NOT EXISTS "store_settings" (
  "id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
  "store_name" text DEFAULT 'PT. Makmur Jaya' NOT NULL,
  "phone" text DEFAULT '' NOT NULL,
  "currency" text DEFAULT 'IDR' NOT NULL,
  "default_customer_name" text DEFAULT 'Pelanggan Umum' NOT NULL,
  "address" text DEFAULT '' NOT NULL,
  "receipt_footer" text DEFAULT '' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS "categories" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "categories_name_unique" UNIQUE("name")
);
CREATE TABLE IF NOT EXISTS "products" (
  "id" serial PRIMARY KEY NOT NULL,
  "sku" text NOT NULL,
  "barcode" text DEFAULT '' NOT NULL,
  "name" text NOT NULL,
  "category_id" integer NOT NULL,
  "price" integer DEFAULT 0 NOT NULL,
  "stock" integer DEFAULT 0 NOT NULL,
  "min_stock" integer DEFAULT 10 NOT NULL,
  "unit" text DEFAULT 'pcs' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "products_sku_unique" UNIQUE("sku")
);
CREATE TABLE IF NOT EXISTS "customers" (
  "id" serial PRIMARY KEY NOT NULL,
  "name" text NOT NULL,
  "phone" text DEFAULT '' NOT NULL,
  "address" text DEFAULT '' NOT NULL,
  "is_default" boolean DEFAULT false NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE IF NOT EXISTS "transactions" (
  "id" serial PRIMARY KEY NOT NULL,
  "invoice_no" text NOT NULL,
  "cashier_id" integer,
  "cashier_name" text NOT NULL,
  "customer_id" integer,
  "customer_name" text NOT NULL,
  "subtotal" integer NOT NULL,
  "discount_type" text DEFAULT 'nominal' NOT NULL,
  "discount_value" integer DEFAULT 0 NOT NULL,
  "discount_amount" integer DEFAULT 0 NOT NULL,
  "total" integer NOT NULL,
  "payment_method" text DEFAULT 'tunai' NOT NULL,
  "amount_paid" integer NOT NULL,
  "change_amount" integer DEFAULT 0 NOT NULL,
  "status" text DEFAULT 'selesai' NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "transactions_invoice_no_unique" UNIQUE("invoice_no")
);
CREATE TABLE IF NOT EXISTS "transaction_items" (
  "id" serial PRIMARY KEY NOT NULL,
  "transaction_id" integer NOT NULL,
  "product_id" integer,
  "sku" text NOT NULL,
  "name" text NOT NULL,
  "category_name" text DEFAULT '' NOT NULL,
  "unit_price" integer NOT NULL,
  "quantity" integer NOT NULL,
  "subtotal" integer NOT NULL
);
CREATE TABLE IF NOT EXISTS "stock_logs" (
  "id" serial PRIMARY KEY NOT NULL,
  "product_id" integer NOT NULL,
  "type" text NOT NULL,
  "quantity" integer NOT NULL,
  "stock_before" integer NOT NULL,
  "stock_after" integer NOT NULL,
  "note" text DEFAULT '' NOT NULL,
  "user_id" integer,
  "user_name" text DEFAULT '' NOT NULL,
  "transaction_id" integer,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "transactions" ADD CONSTRAINT "transactions_cashier_id_users_id_fk" FOREIGN KEY ("cashier_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "transactions" ADD CONSTRAINT "transactions_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "transaction_items" ADD CONSTRAINT "transaction_items_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "transaction_items" ADD CONSTRAINT "transaction_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "stock_logs" ADD CONSTRAINT "stock_logs_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "stock_logs" ADD CONSTRAINT "stock_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "stock_logs" ADD CONSTRAINT "stock_logs_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
`;
