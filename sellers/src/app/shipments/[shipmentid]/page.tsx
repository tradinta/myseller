import ShipmentDetail from "@/components/ShipmentDetail/ShipmentDetail";

export default async function ShipmentPage({ params }: { params: Promise<{ shipmentid: string }> | { shipmentid: string } }) {
  const resolvedParams = await params;
  return <ShipmentDetail shipmentId={resolvedParams.shipmentid} />;
}
