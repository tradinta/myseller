export interface VariantAttribute {
  id: string;
  name: string;
  values: string[];
}

export interface VariantCombo {
  name: string;
  sku: string;
  priceOffset: string;
  stock: number;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  marketing: {
    type: 'promo' | 'coupon' | 'affiliate' | 'none';
    label: string;
    details?: string;
  }[];
  stats: {
    views: number;
    sales: number;
    revenue: number;
    conversion: number;
  };
  image: string;
}

export interface AttributeField {
  name: string;
  label: string;
  type: 'text' | 'select' | 'date' | 'number';
  placeholder?: string;
  options?: string[];
}

export interface CategoryDefinition {
  id: string;
  name: string;
  icon: string;
  description: string;
  colorClass: string;
  specifics: AttributeField[];
}
