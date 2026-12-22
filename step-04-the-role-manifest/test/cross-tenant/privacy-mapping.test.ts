import { describe, expect, it } from "vitest";
import { detect, maskAndRestore, MemoryPlaceholderStore, restore } from "../../src/privacy";

/**
 * The placeholder mapping (step 31) joins the cross-tenant suite: the mapping
 * is personal data, so company B must never restore company A's placeholders.
 */

describe("cross-tenant wall: the placeholder mapping", () => {
  it("company B can never restore A's placeholders, A can", async () => {
    const store = new MemoryPlaceholderStore();
    const text = "Owner paid, call 0300-1234567";
    const masked = await maskAndRestore(text, detect(text), store, "co-a");
    expect(masked.text).not.toContain("0300-1234567");
    expect(await restore(masked.text, store, "co-b")).not.toContain("0300-1234567");
    expect(await restore(masked.text, store, "co-a")).toContain("0300-1234567");
  });

  it("the same placeholder string in two companies keeps two different values", async () => {
    const store = new MemoryPlaceholderStore();
    await store.put("co-a", "[PRIVATE_PERSON_1]", "Zubaida Canary");
    await store.put("co-b", "[PRIVATE_PERSON_1]", "Bilal Canary");
    expect(await store.get("co-a", "[PRIVATE_PERSON_1]")).toBe("Zubaida Canary");
    expect(await store.get("co-b", "[PRIVATE_PERSON_1]")).toBe("Bilal Canary");
  });
});
