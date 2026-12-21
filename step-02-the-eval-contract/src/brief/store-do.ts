import { DurableObject } from "cloudflare:workers";
import type { Brief } from "./index.ts";

/**
 * Brief store Durable Object (step 42): keeps the last two weekly briefs, so
 * "the one that moved most" compares against last week across isolates and
 * restarts. One object (name "brief").
 */
export interface BriefSnapshot {
  latest: Brief | null;
  previous: Brief | null;
}

export class BriefDO extends DurableObject<Record<string, never>> {
  constructor(ctx: DurableObjectState, env: Record<string, never>) {
    super(ctx, env);
  }

  async record(brief: Brief): Promise<void> {
    const current = (await this.ctx.storage.get<BriefSnapshot>("snapshot")) ?? {
      latest: null,
      previous: null,
    };
    await this.ctx.storage.put("snapshot", {
      latest: brief,
      previous: current.latest,
    } satisfies BriefSnapshot);
  }

  async latest(): Promise<Brief | null> {
    const snapshot = await this.ctx.storage.get<BriefSnapshot>("snapshot");
    return snapshot?.latest ?? null;
  }

  async previous(): Promise<Brief | null> {
    const snapshot = await this.ctx.storage.get<BriefSnapshot>("snapshot");
    return snapshot?.previous ?? null;
  }
}

/** Worker-side proxy: every call goes to the one BriefDO instance. */
export class BriefClient {
  constructor(private readonly namespace: DurableObjectNamespace<BriefDO>) {}

  private stub(): DurableObjectStub<BriefDO> {
    return this.namespace.get(this.namespace.idFromName("brief"));
  }

  record(brief: Brief) {
    return this.stub().record(brief);
  }
  latest() {
    return this.stub().latest();
  }
  previous() {
    return this.stub().previous();
  }
}
