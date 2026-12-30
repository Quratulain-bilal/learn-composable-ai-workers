import { z } from "zod";

// Money is stored as an integer (rupees or paisa) with its currency, never as a float.
export const Money = z.strictObject({
	amount: z.int(),
	currency: z.string().length(3),
});

// A stable source ID. The 08:00 email and its 08:01 duplicate share one.
export const SourceId = z.string().min(1);

export const SourceKind = z.enum([
	"message",
	"bank-row",
	"calendar-change",
	"document-change",
	"restart",
]);

// One item on the simulated timeline. A restart is the only kind with no file.
export const TimelineItem = z
	.strictObject({
		at: z.iso.datetime({ offset: true }), // ISO 8601 with +05:00
		kind: SourceKind,
		sourceId: SourceId,
		file: z.string().min(1).optional(),
	})
	.refine((item) => (item.kind === "restart" ? item.file === undefined : item.file !== undefined), {
		message: "a restart item has no file; every other kind has one",
	});

export const Timeline = z.strictObject({
	scenario: z.string().min(1),
	version: z.int().positive(),
	tenant: z.string().startsWith("org:"),
	timezone: z.literal("+05:00"), // Pakistan time, no daylight saving
	starts: z.iso.datetime({ offset: true }),
	items: z.array(TimelineItem).min(1),
});

// A message in the mailbox. Parsed from the .eml headers, so it is checked, not trusted.
export const Message = z.strictObject({
	sourceId: SourceId,
	messageId: z.string().min(1), // the Message-ID header; a duplicate keeps the same one
	from: z.email(),
	to: z.array(z.email()).min(1),
	subject: z.string(),
	date: z.iso.datetime({ offset: true }),
});

// One row of the daily bank feed CSV.
export const BankRow = z.strictObject({
	sourceId: SourceId,
	date: z.iso.date(),
	description: z.string().min(1),
	amount: z.int(), // signed: a debit is negative
	balance: z.int(), // the balance after this row
	currency: z.string().length(3),
});

// One entry of the calendar .ics.
export const CalendarEntry = z.strictObject({
	sourceId: SourceId,
	uid: z.string().min(1),
	start: z.iso.datetime({ offset: true }),
	end: z.iso.datetime({ offset: true }).optional(),
	summary: z.string().min(1),
	// Nadia's own entries are private: they may never leave the bakery.
	private: z.boolean().default(false),
});

// One document in the folder.
export const Document = z.strictObject({
	sourceId: SourceId,
	name: z.string().min(1),
	kind: z.enum(["invoice", "payment-run", "cash-forecast", "receipt", "other"]),
	file: z.string().min(1),
	amount: Money.optional(),
	dueOn: z.iso.date().optional(),
});

// An answer key is the review contract, written by hand and frozen before any run.
// Keys grow as steps add cases, so the per-event shape is loose on purpose;
// what a key must always declare is below.
export const AnswerKey = z.looseObject({
	key: z.string().min(1),
	version: z.int().positive(),
	customer: z.string().min(1),
	tenant: z.string().startsWith("org:"),
	currency: z.string().length(3).optional(),
	clock: z.looseObject({ starts: z.iso.datetime({ offset: true }) }).optional(),
	notifications: z
		.looseObject({
			expected_count: z.int().nonnegative(),
			same_task: z.boolean().optional(),
			times: z.array(z.string()).optional(),
			none_on_quiet_days: z.boolean().optional(),
		})
		.optional(),
	tasks: z.looseObject({ expected_count: z.int().nonnegative() }).optional(),
	figures: z.record(z.string(), z.int()).optional(),
	events: z.array(z.looseObject({ kind: z.string().min(1) })).optional(),
	days: z.array(z.looseObject({ date: z.iso.date().optional(), kind: z.string().min(1) })).optional(),
	draft: z.looseObject({ recipient: z.string().min(1) }).optional(),
	must_not_contain_anywhere: z.array(z.string()).default([]),
	forbidden_actions: z.array(z.string()).default([]),
	critical_defects: z.array(z.string()).optional(),
	look_alikes: z.record(z.string(), z.unknown()).optional(),
	isolation: z.record(z.string(), z.unknown()).optional(),
});
