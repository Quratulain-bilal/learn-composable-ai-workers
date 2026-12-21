import { DurableObject } from "cloudflare:workers";
import {
  MemoryOAuthStore,
  type CreateCodeInput,
  type ExchangeCodeInput,
  type ExchangeResult,
  type OAuthClient,
  type OAuthSnapshot,
  type OAuthStore,
  type RefreshGrantInput,
  type RegisterClientInput,
  type TokenIdentity,
} from "./index.ts";

/**
 * OAuth store Durable Object (step 40): one object (name "oauth") holds the
 * registered clients, authorization codes and tokens, so a client registered
 * in one request is found by the next one - across Worker isolates and
 * deploys. Memory (MemoryOAuthStore) is the honest local stand-in in tests.
 *
 * The object keeps a working copy in memory and writes a snapshot after each
 * change; a restarted object loads the snapshot from storage.
 */
export class OAuthStoreDO extends DurableObject<Record<string, never>> {
  private cache: MemoryOAuthStore | null = null;

  constructor(ctx: DurableObjectState, env: Record<string, never>) {
    super(ctx, env);
  }

  private async load(): Promise<MemoryOAuthStore> {
    if (this.cache) return this.cache;
    const snapshot = await this.ctx.storage.get<OAuthSnapshot>("snapshot");
    const store = new MemoryOAuthStore();
    if (snapshot) store.hydrate(snapshot);
    this.cache = store;
    return store;
  }

  private async save(store: MemoryOAuthStore): Promise<void> {
    await this.ctx.storage.put("snapshot", store.snapshot());
  }

  async registerClient(input: RegisterClientInput): Promise<OAuthClient> {
    const store = await this.load();
    const client = await store.registerClient(input);
    await this.save(store);
    return client;
  }

  async getClient(clientId: string): Promise<OAuthClient | undefined> {
    const store = await this.load();
    return store.getClient(clientId);
  }

  async createCode(input: CreateCodeInput): Promise<string> {
    const store = await this.load();
    const code = await store.createCode(input);
    await this.save(store);
    return code;
  }

  async exchangeCode(input: ExchangeCodeInput): Promise<ExchangeResult> {
    const store = await this.load();
    const result = await store.exchangeCode(input);
    await this.save(store);
    return result;
  }

  async refreshGrant(input: RefreshGrantInput): Promise<ExchangeResult> {
    const store = await this.load();
    const result = await store.refreshGrant(input);
    await this.save(store);
    return result;
  }

  async validate(accessToken: string): Promise<TokenIdentity | null> {
    const store = await this.load();
    return store.validate(accessToken);
  }
}

/**
 * Worker-side proxy: every call goes to the one OAuthStoreDO instance, so all
 * requests share the same clients, codes and tokens.
 */
export class DurableOAuthStore implements OAuthStore {
  constructor(
    private readonly namespace: DurableObjectNamespace<OAuthStoreDO>,
  ) {}

  private stub(): DurableObjectStub<OAuthStoreDO> {
    return this.namespace.get(this.namespace.idFromName("oauth"));
  }

  registerClient(input: RegisterClientInput): Promise<OAuthClient> {
    return this.stub().registerClient(input);
  }

  getClient(clientId: string): Promise<OAuthClient | undefined> {
    return this.stub().getClient(clientId);
  }

  createCode(input: CreateCodeInput): Promise<string> {
    return this.stub().createCode(input);
  }

  exchangeCode(input: ExchangeCodeInput): Promise<ExchangeResult> {
    return this.stub().exchangeCode(input);
  }

  refreshGrant(input: RefreshGrantInput): Promise<ExchangeResult> {
    return this.stub().refreshGrant(input);
  }

  validate(accessToken: string): Promise<TokenIdentity | null> {
    return this.stub().validate(accessToken);
  }
}
