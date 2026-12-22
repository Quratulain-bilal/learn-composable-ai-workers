/**
 * The working folder (step 14): the source of truth is the company's R2
 * prefix, and the prefix is built from the authenticated company - never from
 * a path the model gives. Save writes a manifest of every file and its hash;
 * restore refuses on any mismatch instead of starting from an empty folder
 * (an empty folder would make the chain check fail in the wrong place).
 */

export function companyPrefix(orgId: string): string {
  if (!orgId.startsWith("org:")) throw new Error("the tenant must be org:<id>");
  return `companies/${orgId}/computer/`;
}

/**
 * A path inside the folder, normalized and fenced: no absolute paths, no
 * `..`, no empty segments. This is the only path check.
 */
export function safePath(relative: string): string {
  if (relative.startsWith("/") || relative.includes("\\")) {
    throw new Error(`the path must be relative to the folder, with forward slashes: ${relative}`);
  }
  const parts = relative.split("/");
  if (parts.some((p) => p === ".." || p === "." || p === "")) {
    throw new Error(`the path escapes the folder: ${relative}`);
  }
  return parts.join("/");
}

export interface FolderFile {
  readonly path: string;
  readonly content: string;
}

export interface Manifest {
  readonly files: ReadonlyArray<{ path: string; sha256: string }>;
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Save: the manifest is the folder's truth at this instant. */
export async function saveManifest(files: readonly FolderFile[]): Promise<Manifest> {
  const entries: Array<{ path: string; sha256: string }> = [];
  for (const file of files) {
    entries.push({ path: safePath(file.path), sha256: await sha256(file.content) });
  }
  return { files: entries.sort((a, b) => a.path.localeCompare(b.path)) };
}

export type RestoreResult =
  | { readonly ok: true; readonly files: FolderFile[] }
  | { readonly ok: false; readonly reason: "manifest_mismatch" | "transient_read_error"; readonly item?: string };

/**
 * Restore, inside start, by code. A hash mismatch is not retried (the same
 * bytes will come back); a transient read error may be. Only regular files
 * come back - a symlink or device file in the stored folder is refused.
 */
export async function restoreFolder(input: {
  manifest: Manifest;
  stored: ReadonlyArray<FolderFile & { isRegularFile?: boolean }>;
  transientError?: boolean;
}): Promise<RestoreResult> {
  if (input.transientError) {
    return { ok: false, reason: "transient_read_error" };
  }
  const byPath = new Map(input.stored.map((f) => [f.path, f]));
  if (input.stored.length !== input.manifest.files.length) {
    return {
      ok: false,
      reason: "manifest_mismatch",
      item: `restore_manifest_mismatch: ${input.manifest.files.length} in the manifest, ${input.stored.length} stored`,
    };
  }
  for (const entry of input.manifest.files) {
    const file = byPath.get(entry.path);
    if (!file || file.isRegularFile === false) {
      return {
        ok: false,
        reason: "manifest_mismatch",
        item: `restore_manifest_mismatch: ${entry.path} missing or not a regular file`,
      };
    }
    if ((await sha256(file.content)) !== entry.sha256) {
      return {
        ok: false,
        reason: "manifest_mismatch",
        item: `restore_manifest_mismatch: ${entry.path} does not match its hash`,
      };
    }
  }
  return { ok: true, files: input.stored.map((f) => ({ path: f.path, content: f.content })) };
}
