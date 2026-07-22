import ProductDetail from "@/components/ProductDetail/ProductDetail";

export default async function ProductDetailPage({ params }: { params: Promise<{ productid: string }> | { productid: string } }) {
  const resolvedParams = await params;
  return <ProductDetail productId={resolvedParams.productid} />;
}
