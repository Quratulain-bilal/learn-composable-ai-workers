import { describe, expect, it } from "vitest";
import {
  conversationObjectName,
  parseConversationObjectName,
} from "../src/conversation";

describe("conversation object naming", () => {
  it("builds company:<cid>:conversation:<id>", () => {
    expect(
      conversationObjectName({ companyId: "co_1", conversationId: "conv_abc" }),
    ).toBe("company:co_1:conversation:conv_abc");
  });

  it("round-trips through the parser", () => {
    const ref = { companyId: "co_1", conversationId: "conv_abc" };
    expect(parseConversationObjectName(conversationObjectName(ref))).toEqual(ref);
  });

  it("two conversations of one company never share a name", () => {
    const a = conversationObjectName({ companyId: "co_1", conversationId: "conv_a" });
    const b = conversationObjectName({ companyId: "co_1", conversationId: "conv_b" });
    expect(a).not.toBe(b);
  });

  it("two companies never share a name for the same conversation id", () => {
    const a = conversationObjectName({ companyId: "co_1", conversationId: "conv_x" });
    const b = conversationObjectName({ companyId: "co_2", conversationId: "conv_x" });
    expect(a).not.toBe(b);
  });

  it("refuses ids that could escape the name shape", () => {
    expect(() =>
      conversationObjectName({ companyId: "co:evil", conversationId: "c" }),
    ).toThrow(/companyId/);
    expect(() =>
      conversationObjectName({ companyId: "co_1", conversationId: "a:b" }),
    ).toThrow(/conversationId/);
    expect(() =>
      conversationObjectName({ companyId: "", conversationId: "c" }),
    ).toThrow(/companyId/);
    expect(parseConversationObjectName("not-a-conversation")).toBeNull();
    expect(parseConversationObjectName("company:co_1:conversation:")).toBeNull();
  });
});
