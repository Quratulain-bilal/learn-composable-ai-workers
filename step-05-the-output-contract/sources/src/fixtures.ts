import { parse } from "yaml";
import { Timeline } from "../../src/contracts/fixtures";
import manifest from "./fixture-manifest.json";

type TimelineType = ReturnType<typeof Timeline.parse>;

// Every fixture file, as raw text, bundled at build time (no filesystem in
// Workers). A generated JSON manifest replaces import.meta.glob, which the
// deploy build left untransformed. Regenerate with `npm run fixtures:manifest`
// (or automatically: it is the `predeploy` script).
const files = new Map(Object.entries(manifest as Record<string, string>));

/** Every scenario timeline in the repo, with its folder. */
function timelines(): { dir: string; timeline: TimelineType }[] {
  const found: { dir: string; timeline: TimelineType }[] = [];
  for (const [path, text] of files) {
    if (!/^fixtures\/[^/]+\/v\d+\/timeline\.yaml$/.test(path)) continue;
    const dir = path.slice(0, path.lastIndexOf("/") + 1);
    found.push({ dir, timeline: Timeline.parse(parse(text)) });
  }
  return found;
}

export type ArrivedItem = {
  at: string;
  kind: "message" | "bank-row" | "calendar-change" | "document-change" | "restart";
  sourceId: string;
  file?: string;
  text?: string;
};

/**
 * What this tenant's sources hold by the simulated time `now`.
 * The tenant comes from the verified caller; nothing here reads it from
 * a tool argument.
 */
export function arrivedFor(tenant: string, now: string): ArrivedItem[] {
  const items: ArrivedItem[] = [];
  for (const { dir, timeline } of timelines()) {
    if (timeline.tenant !== tenant) continue;
    for (const item of timeline.items) {
      if (item.at > now) continue;
      items.push({
        ...item,
        text: item.file ? files.get(`${dir}${item.file}`) : undefined,
      });
    }
  }
  return items.sort((a, b) => (a.at === b.at ? 0 : a.at < b.at ? -1 : 1));
}

export function textAt(path: string): string | undefined {
  return files.get(path);
}
