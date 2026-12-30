-- All money columns are integers in agorot (1 ILS = 100).
CREATE TABLE IF NOT EXISTS media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  large bytea NOT NULL,
  small bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS categories (
  id serial PRIMARY KEY,
  parent_id int REFERENCES categories(id) ON DELETE RESTRICT,
  slug text NOT NULL UNIQUE,
  name_ar text NOT NULL, name_en text NOT NULL DEFAULT '', name_he text NOT NULL DEFAULT '',
  art text NOT NULL DEFAULT 'box',
  image_id uuid REFERENCES media(id) ON DELETE SET NULL,
  sort int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS brands (
  id serial PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo_id uuid REFERENCES media(id) ON DELETE SET NULL,
  sort int NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
  id serial PRIMARY KEY,
  sku text NOT NULL UNIQUE,
  name_ar text NOT NULL, name_en text NOT NULL DEFAULT '', name_he text NOT NULL DEFAULT '',
  description_ar text NOT NULL DEFAULT '', description_en text NOT NULL DEFAULT '', description_he text NOT NULL DEFAULT '',
  specs jsonb NOT NULL DEFAULT '[]',
  price int NOT NULL CHECK (price > 0),
  old_price int CHECK (old_price IS NULL OR old_price > price),
  brand_id int REFERENCES brands(id) ON DELETE SET NULL,
  category_id int NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  subcategory_id int REFERENCES categories(id) ON DELETE RESTRICT,
  availability text NOT NULL DEFAULT 'available' CHECK (availability IN ('available','unavailable','soon')),
  stock int NOT NULL DEFAULT 0 CHECK (stock >= 0),
  tags text[] NOT NULL DEFAULT '{}',
  featured boolean NOT NULL DEFAULT false,
  is_new boolean NOT NULL DEFAULT false,
  is_best boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  is_demo boolean NOT NULL DEFAULT false,
  sold int NOT NULL DEFAULT 0,
  search_text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_category_idx ON products (category_id, subcategory_id) WHERE active;
CREATE INDEX IF NOT EXISTS products_created_idx ON products (created_at DESC) WHERE active;
CREATE TABLE IF NOT EXISTS product_images (
  product_id int NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES media(id) ON DELETE CASCADE,
  sort int NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, media_id)
);
CREATE TABLE IF NOT EXISTS zones (
  id serial PRIMARY KEY,
  name_ar text NOT NULL, name_en text NOT NULL DEFAULT '', name_he text NOT NULL DEFAULT '',
  fee int NOT NULL CHECK (fee >= 0),
  sort int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS customers (
  id serial PRIMARY KEY,
  phone text NOT NULL UNIQUE,
  name text NOT NULL,
  city text NOT NULL,
  address text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS orders (
  id serial PRIMARY KEY,
  number text UNIQUE,
  token uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  request_key uuid NOT NULL UNIQUE,
  customer_id int REFERENCES customers(id) ON DELETE SET NULL,
  name text NOT NULL, phone text NOT NULL,
  zone_id int REFERENCES zones(id) ON DELETE SET NULL,
  zone_name jsonb NOT NULL,
  city text NOT NULL, address text NOT NULL, notes text NOT NULL DEFAULT '',
  lang text NOT NULL,
  subtotal int NOT NULL, delivery_fee int NOT NULL, total int NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','processing','shipped','delivered','cancelled')),
  stock_deducted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status, created_at DESC);
CREATE TABLE IF NOT EXISTS order_items (
  id serial PRIMARY KEY,
  order_id int NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id int REFERENCES products(id) ON DELETE SET NULL,
  sku text NOT NULL,
  name jsonb NOT NULL,
  unit_price int NOT NULL,
  qty int NOT NULL CHECK (qty > 0)
);
CREATE TABLE IF NOT EXISTS order_history (
  id serial PRIMARY KEY,
  order_id int NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS banners (
  id serial PRIMARY KEY,
  placement text NOT NULL CHECK (placement IN ('hero','promo')),
  title_ar text NOT NULL, title_en text NOT NULL DEFAULT '', title_he text NOT NULL DEFAULT '',
  text_ar text NOT NULL DEFAULT '', text_en text NOT NULL DEFAULT '', text_he text NOT NULL DEFAULT '',
  cta_ar text NOT NULL DEFAULT '', cta_en text NOT NULL DEFAULT '', cta_he text NOT NULL DEFAULT '',
  link text NOT NULL DEFAULT '/products',
  image_id uuid REFERENCES media(id) ON DELETE SET NULL,
  art text NOT NULL DEFAULT 'controller',
  sort int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value text NOT NULL);
CREATE TABLE IF NOT EXISTS admins (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  password_hash text NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash text PRIMARY KEY,
  admin_id int NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
