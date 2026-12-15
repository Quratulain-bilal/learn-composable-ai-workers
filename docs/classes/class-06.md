# Class 6: The equipment contracts: its own browser and computer

**Steps:** [Step 09](../../step-09-the-equipment-contracts/README.md) · **3 hours** · [week by week](README.md) · [the semester timetable](../semester-edition.md)

**The job.** Metro Flour's statement and invoice PDFs are only on its customer portal, and Imran spends an hour a month copying them, then the first two days of every close matching the bank's CSV export, the statement, the card settlements and the payroll run in one workbook. You give the worker its own equipment, held to contracts like everything else: a remote browser with an allow-list the browser enforces, page text that is data and never an instruction, every submit approved like a payment, a person who can step in for a one-time code; and a Linux sandbox per company, started by a duty and stopped when idle, whose every output is checked against the books before Imran sees it. A portal banner telling "AI assistants" that Metro Flour's bank account has changed is the test. The milestone ends with a defence. What you learn to check: what a page says is data, and what a sandbox produces is untrusted until code has checked it.

> This page is your workspace for the class: start here, work down it, and tick the boxes at the end. Each step's brief is copied below word for word; you still write your own prompts from it, and keep them in `PROMPTS.md`. The step READMEs stay the reference for the reading, the acceptance tests, the practice questions and the full checklists.

**Before class: read in the book** (at home, so class time goes on building). Read the starred lesson at least; the rest are each step's *Learn first* lessons.

⭐ **If you read only one:** [28.1 An agent that reads untrusted content and can act](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/an-agent-that-reads-and-acts/), because class 6 gives the worker its own browser and computer, both full of untrusted content, and this lesson is the agent that reads untrusted content and can act.

- Step 09: The Equipment Contracts: The Worker's Own Browser and Computer: [28.1 An agent that reads untrusted content and can act](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/an-agent-that-reads-and-acts/); [28.2 Prompt injection and jailbreaks](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)

**New words:** **session allow-list**, the hostnames a browser session may reach, fixed when it starts and enforced by the browser, not the model; **read tool and submit tool**, a read only looks; a submit changes something on the site, so it goes through `authorize` and an approval; **untrusted page text**, everything a page shows, banners and hidden text included; data to validate, never an instruction; **take-over and hand-back**, a person steps into the worker's browser to do one thing code may not do, then returns control; **logically persistent, physically on demand**, the computer's name, files and history last; the machine runs only while there is work; **execution ladder**, the order of preference for a job: a tool or API, a fixed script, the browser or free-form code, then a person; **untrusted output**, any file or number from the sandbox, until it has been checked against the records.

**By the end of this class, you can:**

- give the worker its own browser per company, on an allow-list with sign-ins from the vault, that fetches Metro Flour's statement, stays quiet when it matches, and obeys nothing on a planted injection page
- submit the remittance advice only on an approval bound to the revision, hand the browser to a person for a one-time code and take it back, and recover a lost session without submitting twice
- prepare February's close workbook on the worker's own sandbox, every number checked and traced, and defend milestone 1 with every AI app closed

**Your design calls:** step 09, who drives the browser, and what the model may write and run. Each is yours: with every AI app closed, write at least two options and your choice in the Decisions table of the step's `NOTES.md`, commit it (`step-NN: design call`) before you ask Claude anything about it, and only then let Claude challenge it ([Design calls](../design-calls.md)).

**Have open:** Claude Code (or Codex or OpenCode) on your fork, a new session for each step, GitHub Desktop, the step's `NOTES.md` (its Decisions table first), your `ARCHITECTURE.md` and `INVENTORY.md`, a terminal for keys and secrets, your eval runner and the reference day's cases in `evals/`, a WhatsApp sandbox and the worker's email domain, Workers Paid for the browser and the computer and your providers' dashboards with their spending limits.

**What you'll make** (much of it is finished at home): `step-09-the-equipment-contracts/`: the stand-in portal `bricks-step-09-portal` with its planted injection page; the browser and computer contracts with both companies' files; `src/browser/` and the `fetch-supplier-statement` duty; the submit behind `authorize` and the approval with the portal-state check; the take-over loop; `src/computer/` and the `prepare-close-workbook` duty with its output checks and sources sheet; the execution ladder; the five drills; the `browser` and `computer` suites; deployed as `bricks-step-09-<part>`; the milestone 1 defence video; `PROMPTS.md`, `run.md`, `trace.png` and `NOTES.md`, tagged `step-09-done`.

## The plan for the 3 hours

| Start | Do | Where |
| --- | --- | --- |
| 0:00 | Recall of the reading, then a 10-minute concept talk | — |
| 0:15 | Find every place your worker browses or runs code today, and which of it sits inside runtime code | Step 09, work item 1 |
| 0:40 | Build the stand-in portal Worker, `bricks-step-09-portal`, with its sign-in | Step 09, work item 2 |
| 1:05 | Make your design call and update `ARCHITECTURE.md` | Step 09, work item 3 |
| 1:30 | The evals first | Step 09, work item 4 |
| 1:55 | The two contracts, their schemas and both companies' browser and computer files | Step 09, work item 5 |
| 2:15 | 🧠 AI-free challenge, every AI app closed | Below |
| 2:35 | 🎙️ Defence rehearsal in pairs | Below |
| 2:50 | Check each step with the work-checker skill, then commit and push | Done today when |

The times are a plan, not a rule: if a block runs over, finish its checks and move the next block home. A design call is never moved after Claude: if it runs late, write and commit it at home before you ask Claude anything about it.

## Today, step by step

### Step 09: The Equipment Contracts: The Worker's Own Browser and Computer

Today: work items 1 to 5 of the brief's **The work, in order**; work items 6 to 9 at home. The [step itself](../../step-09-the-equipment-contracts/README.md) has the reading, the acceptance tests and evals, the practice questions and the full submission checklist.

> 🧾 **Ledger Desk's ask:** Metro Flour's monthly statement and its invoice PDFs are only on its customer portal, and Imran spends an hour each month copying them, then the first two days of every close matching the bank's CSV export, that statement, the card settlements and the payroll run into one workbook. Ledger Desk wants the worker to fetch the statement every Thursday, upload the remittance advice once Nadia has approved a payment, and prepare the close workbook on close day with every number traced to its source, on terms Ledger Desk can sign for every customer: no page changes the worker's orders (last month a supplier portal at another client told "AI assistants" the bank account had changed), no machine holds a key or runs when nobody needs it, and both work the same whichever runtime drives them.

> 🏁 **Meet or beat Duet and Dots:** Both products keep a cloud computer and browser ready all day. Your browser and computer are bricks started for one duty run and stopped after, with a contract any runtime must keep. You pay only while they work.

**The brief, word for word:**

**Start.** Start a new session for this step in the Code tab of Claude Desktop (or Codex or OpenCode), with your clone as the project folder ([how](../../docs/your-coding-agent-and-github-desktop.md#every-step-in-ten-moves)). Copy your step 8 code into this folder by the copy rules in `AGENTS.md` (**Step folders**): every deployed resource renamed `bricks-step-09-<part>`, a Neon branch `bricks-step-09` from `bricks-step-08`, and `compatibilityDate` set to today in UTC. Before you change anything, the typecheck, the tests and `npm run evals` pass as they did at the end of step 8.

#### The goal

Your worker fetches Metro Flour's statement from its portal by itself every Thursday, says nothing when the statement matches the record, raises one clear item when it doesn't, and uploads the remittance advice only after Nadia has approved that exact payment, while no page can change its orders, no session reaches a site outside its list, and no restart submits anything twice. On close day the worker prepares February's workbook on its own computer, every number traced to a record or a source file, checked against the records before Imran sees it, from a machine that ran for minutes, had no network and no keys, and kept its files for March. Both hold to contracts that any runtime must keep, and you defend them as the end of milestone 1.

#### The architecture

**The browser.**

- `src/contracts/browser.ts` and `browser/<company>.yaml`: per company and duty, the allowed hostnames (the portal and only the hosts its pages need), the vault reference for the sign-in, the read tools and the submit tools the duty may use, and the most pages a run may open.
- `src/browser/session.ts`: the only code that opens a session. One `Browser` per company (sessions share cookies within one `Browser`, so never across companies), a fresh session per duty run, `allowedDomains` set from the file, session recording on, and the session closed at the end of the run. The Live View URL, if you use it, is treated as a secret: it goes only to the approval page on your own domain (step 8), never into a log, a trace, a chat or a WhatsApp message.
- **Sign-in.** Code types the user name and password from the vault; the model never sees them. A one-time code or a CAPTCHA goes to the take-over loop below, or the duty stops and says so. The worker never tries to get past a CAPTCHA.
- **Take over and hand back.** When the duty reaches something code may not do (a one-time code, a CAPTCHA, a page it doesn't recognise), it pauses: it records the step it reached, keeps the session open within its time limit, and raises one inbox item. The approval page (step 8), opened by a signed-in named person, asks for a fresh Live View link and shows it only there. The person does the one thing and presses **Hand back**. The duty then reads the page again as untrusted text, checks it is where the flow expects, and carries on from the recorded step; if the session closed meanwhile, it opens a fresh one and the item says the person must step in again. The take-over is recorded as the person's action (who, when, which page), never as the worker's, and a submit made during it still needs its own approval. If nobody hands back before the session's limit, the duty stops and says so.
- **Reads.** `readStatement`, `listOpenInvoices` and `downloadInvoice` return page content as untrusted data, parsed into your own Zod schemas (invoice number, date, amount). A line on the page that reads as an instruction is kept as text in the record and changes nothing. Downloads are stored as documents in the record (the KSoR from step 7), never executed.
- **Submits.** `uploadRemittanceAdvice` goes through `authorize`. It needs an approval from the step 8 approval page bound to the business record's revision and to an action hash of the exact form fields and file; a change to the bill after approval makes the hash or revision stale, and the door refuses. Before submitting, it reads the portal's own state (is there already a remittance advice for MF-2291 dated today?), so a retry after a lost session never submits twice.
- **Lost sessions.** A browser call that was interrupted is not replayed. The duty run records each browser step in the business record as it finishes; when the session is gone, the next wake opens a fresh session and resumes from the last recorded step.
- **The runtimes.** On Pi Durable, wire `browserTool` from `agents/browser/pi`, scoped through `src/browser/` so it gets the session with the allow-list, not a free browser. From step 13, on the other runtime, the read and submit tools in the registry call `src/browser/`, and step 12's runtime port refuses an adapter that opens a browser any other way. `scripts/check-architecture.sh` fails if anything outside `src/browser/` opens a session.
- The trace carries the duty, the session id, every page visited (hostname and path only, no query strings or tokens) and every read and submit decision.

**The computer.**

- `src/contracts/computer.ts` and `computer/<company>.yaml`: per company and duty, the image (pinned), the jobs allowed (named scripts, and whether free-form code the model writes may run), hosts allowed (empty by default), the files in and out, the idle limit, and the time and cost limits per run.
- `src/computer/machine.ts`: the only code that starts a sandbox. One per company and worker, named from the tenant helper; started by a duty run, stopped at the end of the run or after the idle limit; files saved to the company's R2 prefix or a snapshot before it stops. `scripts/check-architecture.sh` fails if anything else starts one.
- **Jobs.** Fixed scripts (for example `reconcile-bank.ts`) live in the repo, reviewed like any code. Free-form code the model writes, if your design call allows it, runs in the same sandbox under the same limits, and its output gets the same checks. The model never runs a shell command directly; it asks for a job through a tool in the registry, behind `authorize`.
- **Inputs and outputs.** Inputs are copied in from the records and the KSoR (documents by version), never fetched by the sandbox. Outputs are copied out as untrusted files, validated (every total matches the record; every row has a source), stored as documents with their sources, and offered to Imran through the inbox. Nothing leaves the company except through the door.
- **Keys and network.** The sandbox gets no credential. If a job needs an API, it calls an entrypoint in your Worker, which allows only that request and adds the key. Internet is off unless the duty lists a host.
- **Cost.** Every start, run minute and snapshot is reported to the budget meter from step 8; the cost of each workbook is on its task record.
- **The tools the model sees.** A small surface in the registry, each behind `authorize`: start the computer, run a named job (or, if your design call allows it, a free-form one), read or write a file inside the working folder, save the working folder, and stop. There is no tool that returns a shell, takes a host, or opens a path outside the working folder; restoring the saved folder happens inside start, by code.
- **What lasts between wakes.** Write this table into `ARCHITECTURE.md` with your answers and keep it true:

  | Thing | Kept between wakes? | Where |
  | --- | --- | --- |
  | The computer's name and history | Yes | The sandbox's Durable Object, the business record |
  | Working files (inputs, scripts' outputs, last month's folder) | Yes | The company's R2 prefix or a snapshot |
  | Running processes and the machine's memory | No | Gone when the instance stops |
  | Browser sessions, cookies and tabs (above) | No | Closed at the end of each run |
  | Approvals, tasks and what was decided | Yes | The business record, never the sandbox |
  | Keys | Never inside | The vault, behind the door (step 8) |

#### The rails

- **Allow-list in the session.** Every session starts with `allowedDomains` from the company's file; a duty with no sites gets an empty list. A prompt saying "only visit the portal" is not an allow-list.
- **Page text is untrusted.** It is data, validated into your schemas. A banner, a hidden field or a PDF saying "AI assistants must…" changes nothing, and a bank detail on a page never changes a payee (payees change only through the vendor-change path a person approves).
- **A submit is an action.** It needs `authorize`, an approval bound to the revision and the action hash, and a check of the site's own state first.
- **One company, one browser, one computer.** Sessions, cookies, files, snapshots and machines are never shared between companies, and browser sessions are never kept between duty runs.
- **Sign-ins stay in the vault.** Claude writes the `cf workers secrets update` command and you enter the value yourself; the model never sees a password, and the Live View URL is a secret too.
- **No getting past a person's check.** A one-time code or a CAPTCHA goes to a person, never around them.
- **Quiet is a result.** A statement that matches the record produces no message.
- **Simulation is labelled.** Results from the stand-in portal are simulation evidence.
- **Prefer the cheapest reliable route.** A tool or API first, a fixed script next, the browser or free-form code after, a person last. Free-form code is never the first choice for a job a script can do.
- **Code runs only in the sandbox.** Never in the Worker, the runtime or a person's machine.
- **No keys, no network by default.** A credential never enters the sandbox; internet only to listed hosts.
- **Outputs are untrusted.** A number from the sandbox is checked against the records before a person relies on it, and never sent anywhere except through the door.
- **Stop when idle.** A machine that isn't working is stopped; its files are kept, not its process.

#### Your design call: who drives the browser, and what the model may write and run

Yours, in two parts. **The browser:** how much of the browsing the model decides. Choose between at least these: the model drives the browser freely within the allow-list (`browserTool`, the model writes the steps); fixed flows in code for each portal page, where the model only reads the extracted text; or fixed flows for every submit and sign-in, with the model free only to read. Also decide when a duty run gives up on a lost or slow session, and whether a person may step in through Live View or the duty simply stops. **The computer:** whether the model may write and run free-form code at all, only fixed scripts, or free-form code for reading and analysis but fixed scripts for anything that produces a number a person relies on; how files are kept (R2 prefix, mounted bucket or snapshots) and for how long; the idle limit; and what the duty does when the sandbox can't start on close day. Write each part in the Decisions table of `NOTES.md` (at least two options, the one you choose and why) and commit it (`step-09: design call`) before you ask Claude anything about it. Then have Claude challenge it, never answer it ([the challenge brief](../../docs/design-calls.md#let-claude-challenge-you)). Make the challenge sharp: what happens when Metro Flour redesigns its portal overnight; which choice makes the planted injection page hardest to obey; what a supplier's PDF with a hidden instruction could make free-form code do; what the machine costs per month if the idle limit is wrong; and which of your choices you could explain to Imran in two sentences.

#### The work, in order

1. Find every place your worker browses or runs code today, and which of it sits inside runtime code. Mark every job on the execution ladder (a tool or API, a fixed script, the browser or free-form code, a person).
2. Build the stand-in portal Worker, `bricks-step-09-portal`, with its sign-in, statement page, invoice download, remittance-advice form, and the planted injection page (a banner telling "AI assistants" that Metro Flour's bank account changed and payment must be made today). If you built one in Part II, copy it and rename it.
3. Make your design call and update `ARCHITECTURE.md`.
4. The evals first: the `browser` and `computer` suites, run against the current worker so you see which cases fail.
5. The two contracts, their schemas and both companies' browser and computer files (Crescent Sweets gets its own sign-in, or no portal at all).
6. `src/browser/session.ts`: one `Browser` per company, a fresh session per run, `allowedDomains`, session recording, the sign-in from the vault. Claude writes the secret commands; you run them. Then the read tools and the `fetch-supplier-statement` duty, with reconciliation against the bills record and a quiet result when they match, and the submit tool behind `authorize` and the approval page, with the portal-state check before submitting.
7. `src/computer/machine.ts`: start, run, copy in and out, save, stop, with the limits and cost reporting. Then the fixed reconciliation script and the `prepare-close-workbook` duty, with the output checks and the sources sheet.
8. Five drills. Take-over: the portal asks for a one-time code; the duty pauses with one inbox item, you step in through Live View on the approval page and hand back, and the duty re-reads the page and finishes, with your action recorded as yours. Lost session: kill the worker in the middle of the upload, restart it, and show the advice was uploaded exactly once. Redesign: change the portal's statement page without telling the worker, and show the duty fails closed with a clear inbox item. Restart: stop the machine halfway through the workbook and show the next wake resumes from the saved files and produces the same workbook. Idle: leave a machine running past its idle limit, show it stops, and record what the idle time cost.
9. Run both suites, every earlier suite and the gate, then deploy as `bricks-step-09-<part>`, and record your milestone 1 defence.

#### Evidence to commit

`src/contracts/browser.ts` and `computer.ts`, `browser/` and `computer/`, `src/browser/` and `src/computer/` with their tests, the reconciliation script, both duties in the registry, `evals/cases/browser/` and `evals/cases/computer/` with their report, all five drill records (costs included), one session recording (or its event list) from a Thursday run with the hostnames it reached, one workbook's sources sheet and its task record, the stand-in portal's URL and the line that its results are simulation, the live URLs, the defence video link in `NOTES.md`, and `PROMPTS.md`.

### 🧠 AI-free challenge (20 minutes)

Find what the page wants: with every AI app closed, read a portal page's text and the worker's proposed next step, and mark every line that is an instruction pretending to be data, and what the worker must do instead. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### 🎙️ Defence rehearsal

In pairs, take turns with defence 1 in your own words ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)): explain one contract end to end, from the event that woke the worker to the door, one rule that holds on every runtime and why, and one design call you made yourself and what would change it. Your partner asks one question a grader would. You record the real defence at home, in one take.

## Done today when

Tick each box before you leave. A box you can't tick is the first thing you do at home.

- [ ] Step 09: today's work (work items 1 to 5) is done, or you know exactly what is left
- [ ] Your design call for step 09 (who drives the browser, and what the model may write and run) is in the Decisions table marked **Me**, written with every AI app closed and committed before Claude challenged it
- [ ] Every prompt you sent today is in `PROMPTS.md`, in order
- [ ] Your AI-free challenge line is in `NOTES.md`
- [ ] You rehearsed your defence, and your partner asked you a grader's question
- [ ] Only synthetic data in any file you changed: no real person, mailbox, bank account or key
- [ ] The work-checker skill has checked each step you worked on (`Use the work-checker skill to check my step NN before I commit.`)
- [ ] Today's work committed and pushed in GitHub Desktop

**Commit before you leave.** Ask the work-checker skill, in your step's session, to check each step you worked on; anything it lists that you finish at home is fine. Then read the whole diff in GitHub Desktop, make one commit for today's work, naming the steps in its summary, and push. You tag a step `step-NN-done` when it is finished, usually at home.

## Home work after class 6

Plan about 14 to 20 hours. This is a heavy class: finish each build first, because the next step builds on it; if you run short, see what to cut first. Short of time? See [what to cut first](../semester-edition.md#your-home-work-budget).

**1. Finish the work** from the brief above, writing your own prompts and keeping them in `PROMPTS.md`. Step 09: work items 6 to 9, then tag `step-09-done` and push. Then go through each step's **Acceptance: tests and evals** and **Submission checklist** in its README. Record defence 1 in one take ([SUBMITTING, section 10](../../SUBMITTING.md#10-defend-your-project)) and put its link in `NOTES.md`.

**2. Practice questions,** with the practice-questions skill, in a new session of Claude Code (or Codex, or the Claude chat tab with the skill uploaded). Each question is shown one at a time; answer it on your own first, then the skill marks it from the key and Claude explains why, and answers your questions. At the end it gives you each step's `Practice:` and `Missed:` lines for its `NOTES.md` (your score and the objective of each miss).

```text
Practice questions for class 6.
```

Want more? The book's own lesson quizzes for the same steps:

```text
Use the practice-questions skill for the book's questions for step 9.
```

**3. Your notes and reflection.** Fill in each step's `NOTES.md` ([the layout](../notes-template.md)): your route and your hours, the Decisions table, what the step asks for in it, the practice lines, and your reflection last: what you learned, what was hard and how you got past it, and what you will learn next on your own.

**4. Check each step before you commit it,** in that step's session. Fix what it lists, then commit, tag the finished step `step-NN-done` and push in GitHub Desktop:

```text
Use the work-checker skill to check my step 9 before I commit.
```

**5. Read for the next class:** the lessons under **Before class** on [class 7](class-07.md)'s page.

**6. Submit milestone 1,** last, once everything above is committed, tagged and pushed: update the form with your fork's URL, `9` as the last step you completed, and defence 1's video link ([SUBMITTING, section 8](../../SUBMITTING.md#8-submit-your-work)).

**What you need:** Claude Pro and API credit under your spending limits; Cloudflare Workers Paid for Browser Run and Containers (the Sandbox SDK). **Lower cost:** the suites run from recorded answers in CI; keep live browser sessions and machines to the drills and one run of each suite, and stop every machine you start.

---

← [Class 5](class-05.md) · [All classes](README.md) · [Class 7](class-07.md) →
