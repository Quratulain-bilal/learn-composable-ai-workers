/**
 * Release a memory set (publishes <root>/memory/sets/<name>@<version>.json).
 *
 * Usage:
 *   npx tsx scripts/release-memory.ts --name ledger-desk-memories --version 2 --tenant org:sunrise-bakery --records mem-sunrise-001@1,mem-sunrise-002@1 --by user:nadia --note "reason"
 *
 * Validates every record (exists, same tenant, confirmed+active, pinned version). Refuses overwrite.
 */
import { releaseMemorySet } from "../src/memory/release.ts";

function arg(flag: string): string | undefined {
	const i = process.argv.indexOf(flag);
	return i >= 0 ? process.argv[i + 1] : undefined;
}

const name = arg("--name");
const version = Number(arg("--version"));
const tenant = arg("--tenant");
const records = (arg("--records") ?? "")
	.split(",")
	.map((s) => s.trim())
	.filter(Boolean)
	.map((s) => {
		const m = /^(.+)@(\d+)$/.exec(s);
		if (!m) throw new Error(`record pin must be id@version: ${s}`);
		return { id: m[1]!, version: Number(m[2]) };
	});
const by = arg("--by");
const note = arg("--note");

if (!name || !version || !tenant || records.length === 0 || !by) {
	console.error("Usage: --name <name> --version <n> --tenant <org:...> --records <id@v,id@v> --by <actor> [--note <text>]");
	process.exit(1);
}

const { ref, path } = releaseMemorySet({
	root: process.cwd(),
	name,
	version,
	tenant,
	records,
	releasedAt: new Date().toISOString(),
	releasedBy: by,
	note,
});
console.log(`released ${ref} -> ${path}`);