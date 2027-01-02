import { writeFileSync } from "node:fs";
import { parse } from "yaml";
import { readFileSync } from "node:fs";
import { StopRegistry } from "../src/contracts/stop";
import { StopService } from "../src/stop/service";

/**
 * Reproducible local proof for Step 20 stop/hold/resume control path:
 *   npx tsx scripts/prove-stop.ts
 *
 * Exercises stop -> authorizeAction (refused) -> intakeWake (held) ->
 * listHeld -> resume (lists held wakes, none run silently) -> authorizeAction
 * (running), and writes `stop-proof.json`.
 */
const raw = readFileSync("control/stop-switches.yaml", "utf8");
const registry = StopRegistry.parse(parse(raw));
const svc = new StopService(registry);

await svc.stop("org:sunrise-bakery", "bills-worker", "user-nadia", "2027-01-02T00:01:00Z", "operator drill");
const afterStop = svc.authorizeAction("org:sunrise-bakery", "bills-worker", "handoff:verify");
const wake = await svc.intakeWake({
  id: "wake-1",
  companyId: "org:sunrise-bakery",
  workerId: "bills-worker",
  kind: "handoff",
  at: "2027-01-02T00:02:00Z",
  summary: "held handoff verify",
});
const held = svc.listHeld("org:sunrise-bakery", "bills-worker");
const resumed = await svc.resume("org:sunrise-bakery", "bills-worker", "user-nadia", "2027-01-02T00:03:00Z");
const afterResume = svc.authorizeAction("org:sunrise-bakery", "bills-worker", "handoff:verify");

const proof = {
  afterStop,
  wake,
  heldCount: held.length,
  held,
  resumedHeld: resumed.held.length,
  afterResume,
};

writeFileSync("stop-proof.json", JSON.stringify(proof, null, 2) + "\n");
console.log(JSON.stringify(proof, null, 2));
