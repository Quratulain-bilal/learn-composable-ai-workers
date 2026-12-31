import { arrivedFor } from "./fixtures";

function headers(text: string): Record<string, string> {
  const head = text.split(/\r?\n\r?\n/)[0] ?? "";
  const unfolded = head.replace(/\r?\n[ \t]+/g, " ");
  const result: Record<string, string> = {};
  for (const line of unfolded.split(/\r?\n/)) {
    const index = line.indexOf(":");
    if (index > 0) result[line.slice(0, index).toLowerCase()] = line.slice(index + 1).trim();
  }
  return result;
}

function body(text: string): string {
  return text.split(/\r?\n\r?\n/).slice(1).join("\n\n").trim();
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

type Mail = {
  sourceId: string;
  arrivedAt: string;
  messageId: string;
  from: string;
  subject: string;
  date: string;
  body: string;
};

export function mailSearch(
  tenant: string,
  now: string,
  input: { query: string; limit?: number },
): Mail[] {
  const query = input.query.toLowerCase();
  const found: Mail[] = [];
  for (const item of arrivedFor(tenant, now)) {
    if (item.kind !== "message" || !item.text) continue;
    const h = headers(item.text);
    const mail: Mail = {
      sourceId: item.sourceId,
      arrivedAt: item.at,
      messageId: h["message-id"] ?? "",
      from: h.from ?? "",
      subject: h.subject ?? "",
      date: h.date ?? "",
      body: body(item.text),
    };
    const haystack = `${mail.from} ${mail.subject} ${mail.body}`.toLowerCase();
    if (haystack.includes(query)) found.push(mail);
  }
  return input.limit ? found.slice(0, input.limit) : found;
}

type BankRow = {
  sourceId: string;
  arrivedAt: string;
  date: string;
  description: string;
  amount: number;
  balance: number | null;
  currency: string;
};

export function bankTransactions(
  tenant: string,
  now: string,
  input: { from?: string; to?: string },
): BankRow[] {
  const rows: BankRow[] = [];
  for (const item of arrivedFor(tenant, now)) {
    if (item.kind !== "bank-row" || !item.text) continue;
    const [header = "", ...lines] = item.text.trim().split(/\r?\n/);
    const columns = header.split(",").map((c) => c.trim());
    for (const line of lines) {
      const values = line.split(",");
      const record = Object.fromEntries(columns.map((c, i) => [c, values[i]?.trim()]));
      if (record.source_id !== item.sourceId) continue;
      const row: BankRow = {
        sourceId: item.sourceId,
        arrivedAt: item.at,
        date: record.date ?? "",
        description: record.description ?? "",
        amount: Number(record.amount),
        balance: record.balance ? Number(record.balance) : null,
        currency: record.currency ?? "",
      };
      if (input.from && row.date < input.from) continue;
      if (input.to && row.date > input.to) continue;
      rows.push(row);
    }
  }
  return rows;
}

type Calendar = {
  sourceId: string;
  arrivedAt: string;
  uid: string;
  start: string;
  end?: string;
  summary: string;
  private: boolean;
};

function icsTime(value: string): string {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})([+-]\d{4})$/);
  if (!m) return value;
  const [, y, mo, d, h, mi, s, offset] = m;
  return `${y}-${mo}-${d}T${h}:${mi}:${s}${offset?.slice(0, 3)}:${offset?.slice(3)}`;
}

export function calendarList(
  tenant: string,
  now: string,
  input: { from?: string; to?: string },
): Calendar[] {
  const entries: Calendar[] = [];
  for (const item of arrivedFor(tenant, now)) {
    if (item.kind !== "calendar-change" || !item.text) continue;
    for (const event of icsEvents(item.text)) {
      if (event["X-SOURCE-ID"] !== item.sourceId) continue;
      const start = icsTime(event.DTSTART ?? "");
      if (input.from && start.slice(0, 10) < input.from) continue;
      if (input.to && start.slice(0, 10) > input.to) continue;
      entries.push({
        sourceId: item.sourceId,
        arrivedAt: item.at,
        uid: event.UID ?? "",
        start,
        end: event.DTEND ? icsTime(event.DTEND) : undefined,
        summary: event.SUMMARY ?? "",
        private: event.CLASS === "PRIVATE",
      });
    }
  }
  return entries;
}

type Document = {
  sourceId: string;
  arrivedAt: string;
  name: string;
  file: string;
  content: string;
};

export function documentsRead(
  tenant: string,
  now: string,
  input: { sourceId?: string },
): Document[] {
  const documents: Document[] = [];
  for (const item of arrivedFor(tenant, now)) {
    if (item.kind !== "document-change" || !item.text || !item.file) continue;
    if (input.sourceId && item.sourceId !== input.sourceId) continue;
    documents.push({
      sourceId: item.sourceId,
      arrivedAt: item.at,
      name: item.file.split("/").pop() ?? item.file,
      file: item.file,
      content: item.text,
    });
  }
  return documents;
}
