import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, orgId, userId, sessionId, history = [] } = body;

    if (!message || !message.trim()) {
      return NextResponse.json({ error: "Empty message" }, { status: 400 });
    }

    let baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    if (baseUrl.endsWith('/')) baseUrl = baseUrl.slice(0, -1);
    const apiUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;

    const backendRes = await fetch(`${apiUrl}/agent/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        orgId,
        userId,
        sessionId,
        message,
        history
      })
    });

    if (!backendRes.ok) {
      const errText = await backendRes.text().catch(() => '');
      return NextResponse.json({ error: `Backend agent error (${backendRes.status}): ${errText || 'Internal Server Error'}` }, { status: backendRes.status });
    }

    const reader = backendRes.body?.getReader();
    if (!reader) {
      return NextResponse.json({ error: "Backend agent response stream is unavailable." }, { status: 500 });
    }

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
        } catch (streamErr: any) {
          console.error("Error reading backend stream:", streamErr);
        } finally {
          controller.close();
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      }
    });

  } catch (err: any) {
    console.error("Sophia chat handler error:", err);
    return NextResponse.json({ error: `Sophia API error: ${err.message || 'Failed to process chat session'}` }, { status: 500 });
  }
}
