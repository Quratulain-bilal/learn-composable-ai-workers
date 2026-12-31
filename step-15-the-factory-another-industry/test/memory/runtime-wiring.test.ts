import { describe, expect, it } from "vitest";
import { createFakeDoor } from "../../src/dsor";
import { defaultControls } from "../../src/ksor/controls";
import { executeTool } from "../../src/tools/execute";

const ctx = {
	companyId: "org:sunrise-bakery",
	userId: "user:nadia",
	role: "owner" as const,
};

describe("recall_memory tool (runtime wiring)", () => {
	it("recalls from the manifest-named released set through executeTool", async () => {
		const door = createFakeDoor({ companyId: ctx.companyId, userId: ctx.userId, role: ctx.role }, defaultControls(() => false));
		const result = await executeTool(door.door, ctx, "recall_memory", {
			query: "Asif Metro Flour date change call",
		}, { memoryNow: () => "2027-03-01T00:00:00Z" });
		expect(result.ok).toBe(true);
		const data = result.data as any;
		expect(data.memorySet).toBe("ledger-desk-memories@1");
		expect(data.eligibleIds).toEqual(["mem-sunrise-001", "mem-sunrise-002"]);
		expect(data.hits[0].recordId).toBe("mem-sunrise-001");
	});

	it("does not leak another tenant's memories through executeTool", async () => {
		const door = createFakeDoor({ companyId: ctx.companyId, userId: ctx.userId, role: ctx.role }, defaultControls(() => false));
		const result = await executeTool(door.door, ctx, "recall_memory", {
			query: "Bilal escalate Metro Flour",
		}, { memoryNow: () => "2027-03-01T00:00:00Z" });
		expect(result.ok).toBe(true);
		const data = result.data as any;
		expect(JSON.stringify(data.hits)).not.toContain("mem-crescent");
		expect(JSON.stringify(data.hits)).not.toContain("Bilal");
		expect(data.eligibleIds.some((id: string) => id.startsWith("mem-crescent"))).toBe(false);
	});
});
