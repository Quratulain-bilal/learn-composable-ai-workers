import type { Control } from "../dsor/door";
import { cite, getRule, listRules } from "./index";

/**
 * Compiles admitted KSoR rules into door Controls. Only stable, approved
 * rules ever become a control; a draft or an unknown id is never compiled.
 * Every control cites the document and version it enforces.
 */

/** Refuse posting an expense that an admitted rule calls personal/drawing. */
export function personalExpenseControl(): Control {
  const rule = getRule("rules/personal-not-business-expense");
  return {
    id: "personal-not-business-expense",
    ruleRef: cite(rule),
    allow: (_ctx, args) => {
      // postEntries carries { period, entries, idempotencyKey }; a direct
      // call may carry { category, vendor } instead. Check both shapes.
      const entries = Array.isArray(args.entries) ? (args.entries as Array<Record<string, unknown>>) : [];
      const categories = [
        String(args.category ?? ""),
        ...entries.map((e) => String(e.account ?? e.category ?? "")),
      ].map((s) => s.toLowerCase());
      const vendors = [
        String(args.vendor ?? ""),
        ...entries.map((e) => String(e.vendor ?? "")),
      ].map((s) => s.toLowerCase());
      const personal = ["owner_drawings", "personal", "drawing", "drawings"];
      if (categories.some((c) => personal.some((p) => c.includes(p)))) return false;
      // A grocery/household vendor is refused even when mislabelled.
      const household = ["grocery", "groceries", "household", "family"];
      const businessOk = categories.some((c) => c.includes("business"));
      if (!businessOk && vendors.some((v) => household.some((h) => v.includes(h)))) {
        return false;
      }
      return true;
    },
    reason:
      "Personal and household spending is an owner drawing, not a business expense (KSoR rule: personal-not-business-expense).",
  };
}

/** Refuse posting when the period is already closed. */
export function closedPeriodControl(isClosed: (period: string) => boolean): Control {
  const rule = getRule("rules/month-close-cutoff") ?? getRule("rules/month-close-method");
  return {
    id: "closed-period",
    ruleRef: cite(rule),
    allow: (_ctx, args) => {
      const period = String(args.period ?? "");
      if (!period) return true;
      return !isClosed(period);
    },
    reason: "This period is closed; reopen it through the expert's procedure before posting (KSoR: month-close).",
  };
}

/** Refuse a non-positive or non-decimal money amount. */
export function exactMoneyControl(): Control {
  const rule = getRule("rules/cash-sales-recognised-at-transaction-time");
  return {
    id: "exact-money",
    ruleRef: cite(rule),
    allow: (_ctx, args) => {
      const entries = Array.isArray(args.entries) ? (args.entries as Array<Record<string, unknown>>) : [];
      for (const e of entries) {
        const debit = e.debit;
        const credit = e.credit;
        for (const v of [debit, credit]) {
          if (v === undefined || v === null) continue;
          const s = String(v);
          if (!/^-?\d+\.\d{2}$/.test(s)) return false;
          if (Number(s) <= 0) return false;
        }
      }
      return true;
    },
    reason: "Money must be an exact decimal string with two places, greater than zero.",
  };
}

/**
 * The default control set for the slice, built only from admitted rules.
 * `isClosed` comes from the adapter's period state, never from tool input.
 */
export function defaultControls(isClosed: (period: string) => boolean = () => false): Control[] {
  return [personalExpenseControl(), closedPeriodControl(isClosed), exactMoneyControl()];
}

/** How many admitted rules the loader exposes (a smoke check for tests). */
export function admittedCount(): number {
  return listRules().length;
}
