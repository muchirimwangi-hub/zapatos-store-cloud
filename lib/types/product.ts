export interface Product {
  id: string;
  name: string;
  slug: string;
  short_description?: string;
  description?: string;
  price: number;
  compare_at_price?: number;
  stock_quantity: number;
  images: any;
  category: string;
  subcategory?: string;
  brand?: string;
  is_active: boolean;
  is_featured: boolean;
  volume?: string;
  notes?: string[];
  ingredients?: string[];
  personality_tags?: string[];
  sku?: string;
  weight_kg?: number;
  created_at?: string;
}

export interface CartVariantMeta {
  id: string;
  price?: number | string | null;
  weight_kg?: number | string | null;
  stock_quantity?: number | string | null;
  effective_stock?: number | string | null;
  image_url?: string | null;
  attributes?: Record<string, string> | null;
  bundle_parent_id?: string | null;
}

export interface CartItem {
  /** Always product_variants.id (UUID) when a variant is selected. */
  id: string;
  variant_id?: string;
  product: Product;
  quantity: number;
  selectedOptions?: Record<string, string>;
  weight_kg?: number;
  stock_quantity?: number;
  price?: number;
  image_url?: string;
}