import { NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orgId = searchParams.get("orgId");
    const userId = searchParams.get("userId");
    const sessionId = searchParams.get("sessionId");

    if (!orgId || !userId) {
      return NextResponse.json({ isPaid: false, history: [] });
    }

    let url = `${API_URL}/agent/history?orgId=${orgId}&userId=${userId}`;
    if (sessionId) url += `&sessionId=${sessionId}`;

    const backendRes = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      }
    });

    if (!backendRes.ok) {
      return NextResponse.json({ isPaid: false, history: [] });
    }

    const data = await backendRes.json();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("Sophia history proxy error:", err);
    return NextResponse.json({ isPaid: false, history: [] });
  }
}
