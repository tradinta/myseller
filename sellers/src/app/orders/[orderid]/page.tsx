import OrderDetail from "@/components/OrderDetail/OrderDetail";

export default async function OrderPage({ params }: { params: Promise<{ orderid: string }> | { orderid: string } }) {
  const resolvedParams = await params;
  return <OrderDetail orderId={resolvedParams.orderid} />;
}
