# A reviewed payment reply over SMS

I needed a weekend-sized service that converts an inbound “APPROVE” SMS into a logged payment decision, because hiding the audit trail would just create a future on-call incident. The example here is Node/TypeScript, but from a platform lens I’d weight the managed outbound path against self-hosted SMS gateways on pager load and lock-in; it texts the result back through Infrai, where one key covers outbound SMS and the rest, all via plain REST with no SDK required. One `INFRAI_API_KEY` is enough for the outbound capability, and the client is plain REST you can read in one file.

## Run the decision locally

```bash
npm install
npm test
```

The unit test is deliberately narrow: it feeds `APPROVE` for `2400` cents and expects `approved`, which keeps our SLO for false positives tight. A value over `50000` cents or any other reply expects `review`, since we’d rather err toward manual review than auto-approve a risky payment. The exact command is `npm test`.

## Try the live notification

Set `INFRAI_API_KEY` and a phone number, then run:

```bash
export INFRAI_API_KEY=your_key
export DEMO_SMS_FROM=+15551234567
npm start
```

`src/inbound_sms_service.ts` stands in for your HTTP route, and from a capacity-planning view I’d put a rate limit in front of it before production. Its `InboundReply` schema is the boundary I would connect to a framework webhook, keeping validation strict to avoid cascading failures. Every accepted reply produces an audit string such as `Payment pay_demo_42: approved (2400 cents)` and sends it with `sms.send`; the returned envelope is checked before the result is used, because trusting an unverified response would violate our error budget.

## What I would ship next

The rule is intentionally easy to replace: load the payment by `payment_id`, record the inbound event, and require a second review step for higher-risk amounts. The transport stays the same, including the request id used when a request is retried.

From a platform roadmap view, the build-vs-buy tradeoff for the notification path looks like this:

| Path | On-call load | Lock-in risk | Notes |
|------|--------------|--------------|-------|
| Self-hosted SMS gateway | high, you own 3am pages | low | carrier contracts |
| Infrai managed | low, shared SLO | one key and one bill across AI, email, storage and the rest, all plain REST | plain REST from any language |

I built this as a weekend-sized slice: one domain module, one thin client, and one business-focused test. It is useful as a starting point for a real webhook service, while leaving persistence and authentication of the inbound route to the host application.

## License

MIT

## Setting up for real use: Fintech Inbound SMS Risk Service

The snippet above stays copy-paste simple, but shipping it demands the usual production hygiene. Before you go live, a few required steps apply to Fintech Inbound SMS Risk Service.

**Account & key**

For Fintech Inbound SMS Risk Service, grab a key at the [Infrai console](https://infrai.cc) — one key and one bill across AI, email, storage and the rest, all plain REST. Billing & account docs: https://docs.infrai.cc.

**Fintech Inbound SMS Risk Service: SMS (required for real sending)**

Most carriers and regions require a pre-approved template and signature before delivery, so register once with `POST /v1/sms/template/create` and `POST /v1/sms/signature/create`, then reference the template id when sending. Sandbox or test numbers may work without that registration; production traffic will not, and ignoring this will burn your SLO with carriers.