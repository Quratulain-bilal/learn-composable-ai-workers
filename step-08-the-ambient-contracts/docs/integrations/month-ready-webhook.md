# Integration: the `month.ready` webhook

**Status:** built and tested (step 45), version `1` of the event. Code: `src/platform/month-ready.ts`. Tests: `test/platform/month-ready.test.ts`.

When a month's close is delivered, Ledger Desk tells the people who need to know: the shop's accountant can start signing as soon as the month is ready, without asking the owner whether it is.

## The event

| Field | Where | Meaning |
| --- | --- | --- |
| `month.ready` | header `x-ledgerdesk-event` and body `event` | The event name |
| delivery ID | header `x-ledgerdesk-delivery` and body `id` | `month.ready:<company>:<period>:<subscriber>`; one delivery, acted on once |
| signature | header `x-ledgerdesk-signature` | `sha256=<HMAC-SHA256 hex>` of the raw body with the subscriber's secret |
| company | body `companyId` | The company the month belongs to |
| period | body `period` | `YYYY-MM` |
| matter | body `matterId` | The close's case file |
| time | body `at` | ISO timestamp |

Example body:

```json
{
  "id": "month.ready:co-alpha:2026-12:sub-1",
  "event": "month.ready",
  "companyId": "co-alpha",
  "period": "2026-12",
  "matterId": "matter-1",
  "at": "2026-12-10T10:00:00Z"
}
```

## Receiving it

1. Read the raw body first, verify the signature against it, and only then parse it. Never act on an unverified body.
2. De-duplicate on the delivery ID: a retry may arrive with the same ID, and it must be acted on once.
3. Answer `2xx` quickly; do the work after.

Verification in JavaScript, the same code we sign with:

```js
import { verifyWebhook } from "ledgerdesk-webhooks"; // or copy src/platform/webhooks.ts

const raw = await request.text();
if (!(await verifyWebhook(process.env.LEDGERDESK_SECRET, raw, request.headers.get("x-ledgerdesk-signature")))) {
  return new Response("bad signature", { status: 401 });
}
const event = JSON.parse(raw);
```

## Delivery rules

- **Per company only.** A company's event goes to that company's active subscribers, never to another company's URL or secret.
- **Once per delivery.** A delivered delivery is never sent again; a retry sends nothing twice.
- **Retries with a limit.** A failed send (non-2xx or a network error) stays pending and is retried on later events, up to five attempts; after that it is marked failed and a person is told. It is never silently dropped.

## Subscribing

Subscribers are stored per company (`MemorySubscriberStore` is the local stand-in; the same rows live in Neon in production): `{ id, companyId, url, secret, active }`. The secret is per subscriber and never leaves the server or appears in logs.

## What customers build on it

The accountant's intake: a new month's close lands in their queue, they sign in their own tool, and the shop's owner gets a reply from their accountant without either side asking "is it ready yet?". That is the workflow lock-in: their process starts from our event.
