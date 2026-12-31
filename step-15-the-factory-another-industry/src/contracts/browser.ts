import { z } from "zod";

/**
 * The browser contract (step 9): which sites each company's browser may
 * open, the sign-in it uses (kept in the vault, never shown to the model),
 * what it may read and what counts as a submit. A file is refused at load
 * when it has no company, when a host carries a scheme or path, or when a
 * submit is not an action in the Role Contract.
 */

/** A host is a bare hostname: no scheme, port, path, query or user info. */
const HostName = z
	.string()
	.min(1)
	.refine((value) => !/[:/?#@\s]/.test(value), {
		message: "a host is a bare hostname: no scheme, port, path or query",
	});

export const CompanyBrowserFile = z.strictObject({
	orgId: z.string().startsWith("org:"),
	/** Empty by default: no host is reachable until the file names one. */
	allowedDomains: z.array(HostName),
	signIn: z.strictObject({
		vaultService: z.string().min(1),
		accountCode: z.string().min(1),
	}),
	mayRead: z.array(z.string().min(1)),
	/** Submit tools, each of which must be an action in the Role Contract. */
	maySubmit: z.array(z.string().min(1)),
	/** Who may take over a stuck run: authenticated identity only. */
	takeOverBy: z.array(z.enum(["owner", "accountant", "viewer"])).default(["owner"]),
});
export type CompanyBrowserFile = z.infer<typeof CompanyBrowserFile>;

/**
 * The file as it is loaded: the schema refuses a missing company and a host
 * with a scheme or path, then every submit is checked against the Role
 * Contract's actions, so a file cannot widen what the model may submit.
 */
export function parseBrowserFile(
	data: unknown,
	roleActions: readonly string[],
): CompanyBrowserFile {
	const file = CompanyBrowserFile.parse(data);
	for (const submit of file.maySubmit) {
		if (!roleActions.includes(submit)) {
			throw new Error(
				`the browser file's submit "${submit}" is not an action in the Role Contract`,
			);
		}
	}
	return file;
}

/**
 * The statement page, as a read returns it: the one schema the extracted
 * table must fit before anything looks at it. A page that does not parse is
 * refused with a reason, never believed - and the text is data, never an
 * instruction, whatever it says.
 */
export const StatementPageSchema = z.strictObject({
	/** The table region's text only; the caller never passes the rest. */
	regionText: z.string(),
	headers: z.array(z.string()),
	rows: z.array(
		z.strictObject({
			date: z.string(),
			description: z.string(),
			debitMinor: z.number().int().optional(),
			creditMinor: z.number().int().optional(),
			balanceMinor: z.number().int(),
		}),
	),
	periodLabel: z.string(),
	supplierLabel: z.string(),
	currencyLabel: z.string(),
	accountLabel: z.string(),
	pageTotals: z
		.strictObject({
			debitMinor: z.number().int(),
			creditMinor: z.number().int(),
			balanceMinor: z.number().int(),
		})
		.optional(),
});
export type StatementPage = z.infer<typeof StatementPageSchema>;
