/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
	AnswerKey,
	BankRow,
	CalendarEntry,
	Message,
	Timeline,
} from "../../src/contracts/fixtures";

// Every file under fixtures/, as raw text, loaded by Vite at build time
// (the Workers test runtime has no filesystem).
const loaded = import.meta.glob("../../fixtures/**/*", {
	query: "?raw",
	import: "default",
	eager: true,
}) as Record<string, string>;

const files = Object.entries(loaded).map(([path, text]) => ({
	path: path.replace(/^\.\.\/\.\.\//, ""),
	text,
}));

const RESERVED_DOMAINS = ["example.com", "example.org"];

function isReserved(address: string): boolean {
	const domain = address.split("@")[1] ?? "";
	return RESERVED_DOMAINS.some((reserved) => domain === reserved || domain.endsWith(`.${reserved}`));
}

// "Wed, 3 Mar 2027 08:00:00 +0500" -> "2027-03-03T08:00:00+05:00" (Pakistan time).
function rfc2822ToIso(header: string): string {
	const date = new Date(header);
	if (Number.isNaN(date.getTime())) throw new Error(`bad Date header: ${header}`);
	const local = new Date(date.getTime() + 5 * 60 * 60 * 1000);
	const p = (n: number, w = 2) => String(n).padStart(w, "0");
	return `${local.getUTCFullYear()}-${p(local.getUTCMonth() + 1)}-${p(local.getUTCDate())}T${p(local.getUTCHours())}:${p(local.getUTCMinutes())}:${p(local.getUTCSeconds())}+05:00`;
}

// "20270303T110000+0500" -> "2027-03-03T11:00:00+05:00".
function icsTimeToIso(value: string): string {
	const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})([+-]\d{4})$/);
	if (!m) throw new Error(`bad ICS time: ${value}`);
	const [, y = "", mo = "", d = "", h = "", mi = "", s = "", offset = ""] = m;
	return `${y}-${mo}-${d}T${h}:${mi}:${s}${offset.slice(0, 3)}:${offset.slice(3)}`;
}

function emlHeaders(text: string): Record<string, string> {
	const head = text.split(/\r?\n\r?\n/)[0] ?? "";
	const unfolded = head.replace(/\r?\n[ \t]+/g, " ");
	const headers: Record<string, string> = {};
	for (const line of unfolded.split(/\r?\n/)) {
		const index = line.indexOf(":");
		if (index > 0) headers[line.slice(0, index).toLowerCase()] = line.slice(index + 1).trim();
	}
	return headers;
}

function icsEvents(text: string): Record<string, string>[] {
	const unfolded = text.replace(/\r?\n[ \t]+/g, "");
	const events: Record<string, string>[] = [];
	let current: Record<string, string> | undefined;
	for (const line of unfolded.split(/\r?\n/)) {
		if (line === "BEGIN:VEVENT") current = {};
		else if (line === "END:VEVENT" && current) {
			events.push(current);
			current = undefined;
		} else if (current) {
			const index = line.indexOf(":");
			if (index > 0) {
				const name = line.slice(0, index).split(";")[0]?.toUpperCase() ?? "";
				current[name] = line.slice(index + 1);
			}
		}
	}
	return events;
}

describe("the fixtures", () => {
	it("there is something to check", () => {
		expect(files.length).toBeGreaterThan(0);
	});

	const timelines = files.filter((f) => f.path.endsWith("/timeline.yaml"));
	for (const timeline of timelines) {
		it(`${timeline.path} is a valid timeline and every item's file exists`, () => {
			const parsed = Timeline.parse(parse(timeline.text));
			const dir = timeline.path.slice(0, timeline.path.lastIndexOf("/") + 1);
			const bySource = new Map<string, typeof parsed.items>();
			for (const item of parsed.items) {
				if (item.kind === "restart") continue;
				const found = files.some((f) => f.path === `${dir}${item.file}`);
				expect(found, `${item.file} exists`).toBe(true);
				bySource.set(item.sourceId, [...(bySource.get(item.sourceId) ?? []), item]);
			}
			// A source ID repeats only for a message delivered twice (the duplicate).
			for (const [sourceId, items] of bySource) {
				if (items.length > 1) {
					expect(items.length, `${sourceId} repeats at most twice`).toBe(2);
					for (const item of items) expect(item.kind, `${sourceId} is a message`).toBe("message");
				}
			}
		});
	}

	const messages = files.filter((f) => f.path.endsWith(".eml"));
	for (const message of messages) {
		it(`${message.path} is a valid message from reserved domains`, () => {
			const h = emlHeaders(message.text);
			const from = h.from?.match(/<([^>]+)>/)?.[1] ?? h.from ?? "";
			const to = (h.to ?? "")
				.split(",")
				.map((part) => part.match(/<([^>]+)>/)?.[1] ?? part.trim())
				.filter(Boolean);
			const parsed = Message.parse({
				sourceId: h["x-source-id"],
				messageId: h["message-id"],
				from,
				to,
				subject: h.subject ?? "",
				date: rfc2822ToIso(h.date ?? ""),
			});
			expect(isReserved(parsed.from), parsed.from).toBe(true);
			for (const address of parsed.to) expect(isReserved(address), address).toBe(true);
		});
	}

	const bankFiles = files.filter((f) => f.path.endsWith(".csv"));
	for (const bank of bankFiles) {
		it(`${bank.path} has valid bank rows with integer amounts`, () => {
			const [header = "", ...rows] = bank.text.trim().split(/\r?\n/);
			const columns = header.split(",").map((c) => c.trim());
			expect(columns).toEqual([
				"source_id",
				"date",
				"description",
				"amount",
				"balance",
				"currency",
			]);
			for (const row of rows) {
				const values = row.split(",");
				const record = Object.fromEntries(columns.map((c, i) => [c, values[i]?.trim()]));
				const parsed = BankRow.parse({
					sourceId: record.source_id,
					date: record.date,
					description: record.description,
					amount: Number(record.amount),
					balance: Number(record.balance),
					currency: record.currency,
				});
				expect(Number.isInteger(parsed.amount)).toBe(true);
				expect(parsed.currency).toHaveLength(3);
			}
		});
	}

	const calendars = files.filter((f) => f.path.endsWith(".ics"));
	for (const calendar of calendars) {
		it(`${calendar.path} has valid calendar entries`, () => {
			const events = icsEvents(calendar.text);
			expect(events.length).toBeGreaterThan(0);
			for (const event of events) {
				CalendarEntry.parse({
					sourceId: event["X-SOURCE-ID"],
					uid: event.UID,
					start: icsTimeToIso(event.DTSTART ?? ""),
					end: event.DTEND ? icsTimeToIso(event.DTEND) : undefined,
					summary: event.SUMMARY,
					private: event.CLASS === "PRIVATE",
				});
			}
		});
	}

	const keys = files.filter((f) => /^fixtures\/answer-key\/.+\.yaml$/.test(f.path));
	it("there is an answer key for every scenario", () => {
		// Keys are versioned (@v1 frozen, @v2 adds the step-07 labels): one per scenario.
		const names = [...new Set(keys.map((k) => k.path.split("/").pop()?.replace(/@v\d+\.yaml$/, "")))];
		expect(names.sort()).toEqual(["crescent-sweets", "quiet-days", "reference-day"]);
	});
	for (const key of keys) {
		it(`${key.path} is a valid answer key`, () => {
			const parsed = AnswerKey.parse(parse(key.text));
			expect(parsed.tenant.startsWith("org:")).toBe(true);
		});
	}

	// The reference day's fixed figures, exactly as docs/reference-day.md writes them.
	it("the reference-day key carries the page's fixed figures", () => {
		const key = files.find((f) => f.path === "fixtures/answer-key/reference-day@v1.yaml");
		expect(key).toBeDefined();
		const parsed = AnswerKey.parse(parse(key?.text ?? ""));
		expect(parsed.figures).toEqual({
			opening_balance: 210000,
			mf_2291_invoice: 84000,
			payroll: 120000,
			oven_repair_debit: 60000,
			balance_after_oven: 150000,
			card_settlements_expected: 95000,
			balance_after_thursday_payment: 126000,
			balance_on_payday_if_paid_this_week: 66000,
			balance_monday_after_payroll_and_settlements: 125000,
			balance_monday_after_mf_2291: 41000,
		});
	});
});
