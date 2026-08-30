const BASE = "https://api.infrai.cc";

type Envelope<T> = { ok: boolean; data?: T; error?: { code?: string; hint?: string }; metadata?: Record<string, unknown> };

async function send(payload: { to: string; body: string }, requestId: string): Promise<Envelope<{ message_id: string }>> {
  const key = process.env.INFRAI_API_KEY;
  if (!key) throw new Error("INFRAI_API_KEY is required");
  let delay = 300;
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(`${BASE}/v1/sms/send`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": requestId }, body: JSON.stringify(payload) });
    const envelope = (await response.json()) as Envelope<{ message_id: string }>;
    if (envelope.ok) return envelope;
    if (response.status === 429 && attempt < 2) { const retryAfter = Number(response.headers.get("Retry-After")); await new Promise((r) => setTimeout(r, Number.isFinite(retryAfter) ? retryAfter * 1000 : delay)); delay *= 2; continue; }
    throw new Error(envelope.error?.hint ?? envelope.error?.code ?? "SMS request rejected");
  }
  throw new Error("SMS request rejected after retries");
}

export const infrai = { sms: { send } };
