# Bricks We Haven't Built

The vision behind this bootcamp is to **give every ambient AI worker its own computer, browser, identity, memory, tools and responsibilities bricks, while retaining the freedom to choose its intelligence.** You build each of those: responsibilities as the duty registry (step 8), identity (step 8), memory (step 10), tools (step 6), the browser and the computer (step 9), all first built in Part II and held to contracts here, with the model port (step 12) and the runtime port (steps 12 to 14) keeping the choice of intelligence with the company.

The main objective of the Academy's Parts II and III is to build **vertical AI Workers**, apps like Anthropic's **Claude Duet** and OpenAI's **Dots** but built for one industry's work ([why](https://github.com/panaversity/learn-ambient-ai-workers/blob/main/docs/the-always-on-shift.md#why-we-call-them-ai-workers)). As general products, Duet and Dots do more than that. This page lists what they offer that this bootcamp leaves out, so you know what is still missing from your worker, why we left it out, and where it would plug in if you build it yourself. It ends with what your worker does that neither product documents.

> 🔎 **Where this comes from.** Panaversity's comparison of the two products' official announcements, help pages and admin documentation, dated **13 December 2026**. Every line below is what a maker's documentation described on that date, not something Panaversity tested. Features roll out by plan and country and change often; check the current [Duet guide](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet) and [Dots guide](https://help.openai.com/en/articles/20001530-getting-started-with-your-dot) before you quote any of them to a client. "Limited" means the documentation describes it as beta, conditional, by plan or partly supported.

## How to use this list

- **After step 21, pick one and build it** if your clients need it. Build it the way you built every other brick: a versioned contract in `src/contracts/`, the one module that owns it, a rail it must not break, an eval suite in `evals/cases/<suite>/` that passes on both adapters, and a line in `ARCHITECTURE.md`. It isn't graded, but it makes a strong piece for [your graduate portfolio](graduate-portfolio.md).
- **Keep the execution ladder.** Whatever you add, the worker should use the most reliable and cheapest authorized way for each job: a tool or API first, then a script, then its browser, then graphical computer use, then a person (step 9).
- **No brick may weaken a rail.** A new channel is still behind the inbox and contact contract, a new place to act is still behind the door and `authorize`, and nothing a new brick reads is ever an approval.

## Talking to people

| Brick not built | What Duet and Dots document | Why we left it out | Where it would plug in |
| --- | --- | --- | --- |
| **Voice, including Urdu and Roman Urdu** | Both: voice conversation and real-time voice calls with the assistant | Speech adds a second model path, consent rules for recordings and a new class of personal data, and the reference day is text | A voice channel behind the contact contract (step 8), with speech-to-text and text-to-speech models chosen by the model port's policy; an approval still happens only on the signed approval page |
| **Telegram, Slack identity, iMessage and RCS** | Slack in both; a dedicated Slack identity, iMessage and RCS limited in Dots (texting is a limited beta in some countries) | WhatsApp and email already prove the gateway; each extra channel repeats the same contract | One more channel adapter in the human gateway (step 8), listed per person in the contact contract with consent and quiet hours |
| **Phone and desktop apps, CarPlay** | Both: web, iOS, Android and Mac apps; a Windows app and CarPlay in Dots | Your worker is reached through your MCP App, WhatsApp and email, which need no app store | Not a brick of the worker: a client app that reads the inbox through your MCP server |
| **Topic channels and many projects at once** | Separate topic channels in Duet; task-specific conversations and several projects at once in Dots | One inbox per person keeps the interruption policy simple to test | The inbox brick (step 8): threads keyed by task in the business record |
| **A name, an avatar and a personality** | Dots: a custom name, avatar, handle and an AI pet; not documented for Duet | A business worker introduces itself honestly as a worker; a persona is a product choice, not a safety brick | The principal (step 8): display name and signature are already data |

## Acting in the world

| Brick not built | What Duet and Dots document | Why we left it out | Where it would plug in |
| --- | --- | --- | --- |
| **A person's own computer** | Local files, apps and commands: limited in Duet (Mac, approved apps and folders), documented in Dots through its desktop app | It puts the worker on a machine the company doesn't control, beside a person's own keys and files | A second computer adapter behind the computer contract (step 9), with its own allow-list of folders and apps and an approval for every action |
| **Graphical desktop use** (clicking through a desktop's windows) | A cloud desktop and its apps: limited in Duet, documented in Dots, which also lets you look inside its cloud computer | It is the least reliable and most expensive rung of the execution ladder, and a Linux sandbox with scripts does the close | A rung on the computer brick (step 9), used only where no tool, script or browser can do the job |
| **Password manager** | 1Password limited in both; a built-in password manager in Dots, announced for Duet | The vault in step 8 already keeps keys out of the model; a person's password manager is a person's secrets | The identity brick's credential references (step 8), resolved only behind the door |
| **Watching the browser live at any time** | Both: watch the assistant's browser as it works (and Dots lets you look inside its cloud computer) | Step 9 builds take-over and hand-back, but shows a Live View link only for that, to a signed-in named person on the approval page; a watch-any-time view hands out a live credential to a signed-in session | The approval page (step 8): a session recording of each run to review afterwards, or a Live View link issued per request to a named person, logged as their access |
| **Personal shopping and errands** | Shopping help, comparisons and approved checkout in both; reservations, groceries, food delivery, price drops, refunds and price matching documented in Dots, limited in Duet. Their payment partners are described as US-only | This Academy builds business workers, and these payment rails aren't available in Pakistan | The commerce contract (step 19): a buying duty with its own mandate band and cap |
| **Personal finance and health context** | Limited in Dots through plugins; not documented for Duet | Special-category data the bakery's worker never needs | A data class in the model port's policy (step 12) and the role's data limits (step 4) |

## Getting work done

| Brick not built | What Duet and Dots document | Why we left it out | Where it would plug in |
| --- | --- | --- | --- |
| **Delegating to a coding agent** | Both start coding-agent sessions (Claude Code in Duet, Codex in Dots), run tests and prepare changes for review | Your worker keeps books; delegating code is a different role, and in this Academy you are the one who directs the coding agent | A handoff (step 16) to a second worker whose Role Contract allows code changes in a repo, with a person reviewing every change |
| **Its own calendar** | Both watch calendars, find conflicts, schedule and prepare for meetings | The bakery's deadlines live in the business record, and a calendar brings a person's private diary into scope | A calendar source in event intake (step 8) and a `schedule-meeting` action behind `authorize` |
| **Presentations, videos and websites** | Both make documents, slides, spreadsheets, dashboards and sites; videos in Dots; a gallery of finished work in Duet | The close workbook (step 9) and the readout (step 21) are the deliverables this role needs | The computer brick (step 9) with a new job type, and a finished-work list read from the business record |
| **Searching past conversations, a shared to-do list** | Conversation search in Duet (limited in Dots); a shared to-do list and saved tasks in Duet | The business record already holds every task, decision and revision, so the worker's history is searchable there | A read tool over the business record and the activity record (steps 7 and 8) |

## Running it in an organisation

| Brick not built | What Duet and Dots document | Why we left it out | Where it would plug in |
| --- | --- | --- | --- |
| **An admin console** | Both: turning the assistant on for an organisation, member access and connector restrictions; policies for the cloud browser, network, computer and password manager, an admin pause and usage analytics documented in Dots, limited in Duet | Your manifest, contracts and stop switch already hold these settings; a console is their user interface | An MCP App over the manifest, the contracts and the stop switch (step 20), with every change made by a named person and recorded |
| **Specialist workers for a department** | Limited in Dots: enterprise pilots of specialist dots with their own identities and credentials (procurement, invoices, marketing, support, contracts); not documented for Duet | This is what you already built: step 15's second worker in another industry, assembled from your bricks | The factory (step 15) |

## What your worker does that neither product documents

The same comparison found no documented way, in either product, to do these. Your bricks do them, and they are your strongest answer when a client asks "why not just buy Duet or Dots?" Say them as claims you can prove from your own evidence, not as a promise that the products can't.

| What your worker does | Where you built it |
| --- | --- |
| **Wakes on the event itself.** Duet's guide describes checking connected accounts periodically, so it doesn't promise to notice an event at once; your worker is woken by the event through intake, deduplicated before any model call | Steps 8 and 12 |
| **The company chooses the model, from any provider**, with its own keys, open-weight models included, a policy on which model may see which data, and a fallback that never widens the policy | Step 12 |
| **The company chooses the runtime**, a Claude one or an open one, per company, proved with the same reference day | Steps 12 to 14 |
| **A money budget per task, duty and month**, with the cost of each task in the record | Step 8 |
| **Models compared continuously**, on the reference day and a live suite, before any company moves | Steps 11 and 14 |
| **A price per accepted outcome**, built from cost per task and the acceptance rate | Steps 19 and 20 |
| **Runs on the company's own accounts**, on Cloudflare and Neon, with the code in its own repo | Every step |

Two cautions. Both products may add any of these at any time, so date the claim when you make it. And none of this makes your worker better at the work itself: that is measured, on the reference day and in the field, not argued.
