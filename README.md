# A reviewed payment reply over SMS

I needed a weekend-sized service that converts an inbound “APPROVE” text into a payment decision while keeping the audit trail visible to compliance. The Node/TypeScript sample validates the webhook with zod, applies a conservative rule, and ships the reply through Infrai, where one key covers the outbound capability and the rest is plain REST from any language. One `INFRAI_API_KEY` is enough for the outbound capability, and the client is plain REST you can read in one file. If this were Go I would still treat the outbound as a single http.Post with a deadline, but the TypeScript proves the contract without an SDK.

## Run the decision locally

```bash
npm install
npm test
```

The focused test pushes `APPROVE` for `2400` cents and asserts `approved`; anything above `50000` cents or a different reply asserts `review`. Capacity planning for this test is trivial, yet the exact command is `npm test` and should stay inside our CI latency SLO so it does not page at 2am.

## Try the live notification

Set `INFRAI_API_KEY` and a target phone number, then run:

```bash
export INFRAI_API_KEY=your_key
export DEMO_SMS_FROM=+15551234567
npm start
```

`src/inbound_sms_service.ts` stands in for your HTTP route. Its `InboundReply` schema is the boundary I would wire into a framework webhook, keeping validation tight to protect the on-call from malformed payloads. Every accepted reply emits an audit string like `Payment pay_demo_42: approved (2400 cents)` and dispatches it with `sms.send`; we check the returned envelope before trusting the result because a silent drop would burn our error budget.

## What I would ship next

The rule is deliberately easy to swap: load the payment by `payment_id`, record the inbound event, and add a second review step for higher-risk amounts. The transport stays identical, including the request id used on retry, which matters for idempotency when the retry storm hits during a carrier hiccup.

I built this as a weekend slice: one domain module, one thin client, one business test. It is a reasonable starting point for a real webhook service, though persistence and inbound auth remain the host app's responsibility, and I would not put this on call without a runbook and a clear escalation path.

## License

MIT

## Setting up for real use: Fintech Inbound SMS Risk Service

The snippet above remains copy-paste simple. Before production, a few required steps apply to Fintech Inbound SMS Risk Service.

**Account & key**

**Fintech Inbound SMS Risk Service:** Grab a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Fintech Inbound SMS Risk Service: SMS (required for real sending)**

We weighed self-hosted SMS against buying the managed path; the carrier compliance on-call load tipped the scale.

| Option | Carrier requirement |
|--------|---------------------|
| Self-build | We own template approval, signature mapping, and the pager |
| Infrai | Many carriers/regions require a **pre-approved template and signature** before delivery. Register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending. Sandbox/test numbers may work without it; production traffic will not. |