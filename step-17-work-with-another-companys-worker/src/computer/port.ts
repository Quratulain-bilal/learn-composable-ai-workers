/**
 * The working folder's port (step 9): the company's own R2 prefix (or a
 * snapshot) behind one small interface. The tools never touch a bucket
 * directly, every path is checked against the company's computer file
 * first, and the prefix itself is built from the authenticated company
 * (src/computer/files.ts) - never from a path the model gives.
 */

export interface ComputerFolderPort {
  /** The file's content, or undefined when the folder has no such file. */
  read(path: string): Promise<string | undefined>;

  /** One file inside the folder; the caller has already checked the prefix. */
  write(path: string, content: string): Promise<void>;

  /** Every file in the folder - the input to save's manifest. */
  list(): Promise<ReadonlyArray<{ path: string; content: string }>>;
}
