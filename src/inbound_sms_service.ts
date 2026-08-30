import { z } from "zod";
import { infrai } from "./infrai_sms.js";

export const InboundReply = z.object({ from: z.string().min(7), text: z.string().trim().min(1), payment_id: z.string().min(1), amount_cents: z.number().int().positive() });
export type InboundReply = z.infer<typeof InboundReply>;

export function decidePayment(reply: InboundReply): "review" | "approved" {
  const normalized = reply.text.toUpperCase();
  return normalized === "APPROVE" && reply.amount_cents <= 50000 ? "approved" : "review";
}

export async function handleInbound(body: unknown) {
  const reply = InboundReply.parse(body);
  const decision = decidePayment(reply);
  const audit = `Payment ${reply.payment_id}: ${decision} (${reply.amount_cents} cents)`;
  await infrai.sms.send({ to: reply.from, body: audit }, `payment-reply-${reply.payment_id}`);
  return { payment_id: reply.payment_id, decision, audit };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sample = { from: process.env.DEMO_SMS_FROM, text: "APPROVE", payment_id: "pay_demo_42", amount_cents: 2400 };
  if (!sample.from) throw new Error("DEMO_SMS_FROM is required");
  console.log(await handleInbound(sample));
}
