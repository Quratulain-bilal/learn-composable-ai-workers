import { z } from "zod";

/**
 * The computer contract (step 9): the sandbox one company's worker may run -
 * its image, the jobs it may run, the hosts it may reach (none by default),
 * the files it may read and write, and its time and cost limits. A file is
 * refused at load when it has no company, when a host carries a scheme or
 * path, or when a job is not an action in the Role Contract.
 */

/** A host is a bare hostname: no scheme, port, path, query or user info. */
const HostName = z
	.string()
	.min(1)
	.refine((value) => !/[:/?#@\s]/.test(value), {
		message: "a host is a bare hostname: no scheme, port, path or query",
	});

export const CompanyComputerFile = z.strictObject({
	orgId: z.string().startsWith("org:"),
	/** The sandbox image the machine starts from. */
	image: z.string().min(1),
	/** Job tools this machine may run, each an action in the Role Contract. */
	jobs: z.array(z.string().min(1)),
	/** Hosts the sandbox may reach; empty means no network at all. */
	hosts: z.array(HostName),
	files: z.strictObject({
		/** Prefixes inside the company's working folder it may read. */
		read: z.array(z.string().min(1)),
		/** Prefixes inside the company's working folder it may write. */
		write: z.array(z.string().min(1)),
	}),
	limits: z.strictObject({
		idleMinutes: z.number().int().positive(),
		perRunMaxMinutes: z.number().int().positive(),
		machineMaxMinutes: z.number().int().positive(),
		/** Hard ceiling in USD for one machine's whole life. */
		maxCostUsd: z.number().nonnegative(),
	}),
});
export type CompanyComputerFile = z.infer<typeof CompanyComputerFile>;

/**
 * The file as it is loaded: the schema refuses a missing company and a host
 * with a scheme or path, then every job is checked against the Role
 * Contract's actions, so a file cannot put a job on the machine that the
 * contract does not allow.
 */
export function parseComputerFile(
	data: unknown,
	roleActions: readonly string[],
): CompanyComputerFile {
	const file = CompanyComputerFile.parse(data);
	for (const job of file.jobs) {
		if (!roleActions.includes(job)) {
			throw new Error(
				`the computer file's job "${job}" is not an action in the Role Contract`,
			);
		}
	}
	return file;
}
