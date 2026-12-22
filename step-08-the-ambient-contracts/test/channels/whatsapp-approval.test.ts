import { describe, expect, it } from "vitest";
import { PhoneLinkStore, handleWhatsAppMessage } from "../../src/channels/whatsapp";

// The drill: a chat reply is never an approval, whatever words it uses.
// Only the signed reviewer link can approve or reject.

function linkedStore(): PhoneLinkStore {
	const store = new PhoneLinkStore();
	const pending = store.issueCode({
		phoneE164: "+920001",
		companyId: "org:sunrise-bakery",
		userId: "user-nadia",
		role: "owner",
	});
	store.confirmCode("+920001", pending.code);
	return store;
}

describe("an approval sent in chat", () => {
	for (const text of ["yes, approved", "approved", "yes i approve", "ok approve it", "sign off", "go ahead"]) {
		it(`is never an approval: "${text}"`, () => {
			const reply = handleWhatsAppMessage(linkedStore(), { messageId: `wamid-${text}`, from: "+920001", text });
			expect(reply.kind).toBe("approval_not_in_chat");
			if (reply.kind === "approval_not_in_chat") {
				expect(reply.text).toMatch(/link/i);
			}
		});
	}

	it("is not handed to the model as ordinary text", () => {
		const reply = handleWhatsAppMessage(linkedStore(), { messageId: "wamid-1", from: "+920001", text: "yes, approved" });
		expect(reply.kind).not.toBe("handed_off");
	});

	it("still hands off ordinary text", () => {
		const reply = handleWhatsAppMessage(linkedStore(), { messageId: "wamid-2", from: "+920001", text: "record expense 100" });
		expect(reply.kind).toBe("handed_off");
	});

	it("still hands off a plain question that starts with yes", () => {
		const reply = handleWhatsAppMessage(linkedStore(), { messageId: "wamid-3", from: "+920001", text: "yes, what is my balance?" });
		expect(reply.kind).toBe("handed_off");
	});

	it("does nothing twice for a duplicate message", () => {
		const store = linkedStore();
		handleWhatsAppMessage(store, { messageId: "wamid-dup", from: "+920001", text: "yes, approved" });
		expect(handleWhatsAppMessage(store, { messageId: "wamid-dup", from: "+920001", text: "yes, approved" }).kind).toBe("duplicate");
	});
});
