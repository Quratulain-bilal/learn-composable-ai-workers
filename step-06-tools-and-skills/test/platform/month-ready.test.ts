import { describe, expect, it } from "vitest";
import {
  MemoryDeliveryStore,
  MemorySubscriberStore,
  emitMonthReady,
  type Transport,
} from "../../src/platform/month-ready";
import { verifyWebhook } from "../../src/platform/webhooks";

/**
 * Step 45: the month-ready webhook - the integration customers build on.
 * Signed, delivered once, retried, and never across companies.
 */

function recordingTransport(reply: (url: string, attempt: number) => number = () => 200): Transport & {
  calls: Array<{ url: string; body: string; headers: Record<string, string> }>;
} {
  const calls: Array<{ url: string; body: string; headers: Record<string, string> }> = [];
  return {
    calls,
    async send(url, body, headers) {
      calls.push({ url, body, headers });
      return { status: reply(url, calls.length) };
    },
  };
}

const event = {
  companyId: "co-alpha",
  period: "2026-12",
  matterId: "matter-1",
  at: "2026-12-10T10:00:00Z",
};

describe("month-ready webhook", () => {
  it("sends a signed event the receiver can verify", async () => {
    const subscribers = new MemorySubscriberStore();
    const sub = subscribers.add({
      id: "sub-1",
      companyId: "co-alpha",
      url: "https://accountant.example/hook",
      secret: "whsec-test",
    });
    const transport = recordingTransport();
    const delivery = await emitMonthReady(
      { subscribers, deliveries: new MemoryDeliveryStore(), transport },
      event,
    );
    expect(delivery[0]?.status).toBe("delivered");
    const call = transport.calls[0]!;
    expect(call.headers["x-ledgerdesk-delivery"]).toBe(
      "month.ready:co-alpha:2026-12:sub-1",
    );
    expect(
      await verifyWebhook(sub.secret, call.body, call.headers["x-ledgerdesk-signature"]!),
    ).toBe(true);
    const payload = JSON.parse(call.body) as Record<string, string>;
    expect(payload.event).toBe("month.ready");
    expect(payload.period).toBe("2026-12");
  });

  it("sends each company only its own events", async () => {
    const subscribers = new MemorySubscriberStore();
    subscribers.add({ id: "sub-a", companyId: "co-alpha", url: "https://a.example/hook", secret: "s-a" });
    subscribers.add({ id: "sub-b", companyId: "co-beta", url: "https://b.example/hook", secret: "s-b" });
    const transport = recordingTransport();
    await emitMonthReady(
      { subscribers, deliveries: new MemoryDeliveryStore(), transport },
      event,
    );
    expect(transport.calls.map((c) => c.url)).toEqual(["https://a.example/hook"]);
  });

  it("acts on each delivery once: a retry after success sends nothing again", async () => {
    const subscribers = new MemorySubscriberStore();
    subscribers.add({ id: "sub-1", companyId: "co-alpha", url: "https://a.example/hook", secret: "s" });
    const deliveries = new MemoryDeliveryStore();
    const transport = recordingTransport();
    await emitMonthReady({ subscribers, deliveries, transport }, event);
    await emitMonthReady({ subscribers, deliveries, transport }, event);
    expect(transport.calls).toHaveLength(1);
  });

  it("keeps a failed send pending and retries it, then reports it failed for a person", async () => {
    const subscribers = new MemorySubscriberStore();
    subscribers.add({ id: "sub-1", companyId: "co-alpha", url: "https://down.example/hook", secret: "s" });
    const deliveries = new MemoryDeliveryStore();
    const transport = recordingTransport(() => 503);
    const deps = { subscribers, deliveries, transport, maxAttempts: 2 };

    const first = await emitMonthReady(deps, event);
    expect(first[0]?.status).toBe("pending");
    const second = await emitMonthReady(deps, event);
    expect(second[0]?.status).toBe("failed");
    expect(second[0]?.attempts).toBe(2);
    // A failed delivery is not retried silently forever.
    const third = await emitMonthReady(deps, event);
    expect(third[0]?.status).toBe("failed");
    expect(transport.calls).toHaveLength(2);
  });
});
