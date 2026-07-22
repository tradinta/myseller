export interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  comparePrice?: number;
  stock: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  location: string;
  rating: number;
  reviewsCount: number;
  image: string;
  condition: 'New' | 'Refurbished' | 'Used';
  isFlashSale?: boolean;
  isNewArrival?: boolean;
  sellerName?: string;
  categorySpecifics?: any;
  description?: string;
  sellerId?: string | null;
  title?: string;
  media?: string[];
  organization?: {
    id: string;
    name: string;
    [key: string]: any;
  };
}

export interface CartItem {
  id?: string;
  userId?: string;
  productId?: string;
  product: Product;
  quantity: number;
  createdAt?: string;
  updatedAt?: string;
}
