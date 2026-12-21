# Triggers suite report (step 6)

Run: 2027-03-03 fixtures, vitest in the Workers runtime, no model and no key.
Command: `npx vitest run test/evals/triggers.test.ts`
Result: **17 of 17 cases passed** (measured, 2026-12-17).

| Group | Cases | What it proves |
| --- | --- | --- |
| fires | 3 | The brief is due at 07:30 Asia/Karachi (`30 7 * * *` = 02:30 UTC), not at 08:01, and the fire carries the tenant's local date. |
| catchup | 3 | A 07:00-09:00 outage owes **one** late run per duty wearing the schedule's own key (`sched:<localDate>`); an outage that misses nothing owes nothing; two missed ticks in one window are still one run. |
| quiet | 4 | The quiet window is wall clock in the tenant's zone: 22:30 and 06:59 are quiet, 07:00 sharp and 21:59 are not (the window crosses midnight). |
| intake | 7 | Quiet hours hold a mail notification until `quietEndsAt` (flushed once at 07:00, not at 06:59); a bank payment alert reaches through quiet hours; a reply revises and pings again (resume); a redelivered reply is a duplicate; the reference day's 07:30 brief arrives once and its redelivery costs nothing; the reference day's 08:01 duplicate opens no second task and a routine receipt opens no task, no run and no ping. |

Scoring is code (expectations in each case); no judge and no model involved.

## Acceptance tests beside the suite

`test/triggers/acceptance.test.ts` (6 passed):

- A two-hour outage produces one catch-up run **per duty** (two duties = two runs), and redelivering both catch-ups changes nothing (2 model calls, 2 notifications, not 4).
- A duty run waiting 24 simulated hours for an approval has `storage.getAlarm()` set to exactly `now + 24h` - it sleeps on the alarm, not on a timer in memory.
- The approval resumes it (`state: resumed`) and deletes the alarm; an approval under another action key is refused; an alarm that fires first ends the wait as `timedOut`, never as a resume.

The "no stays-in-memory warning" line from the brief is proven by the alarm being set (a `setTimeout` would leave no alarm); the runtime warning itself is not capturable inside vitest - recorded as such, not claimed.
