import { bindings, defineConfig, exports, triggers } from "cf/config";

export default defineConfig(({ mode }) => {
	const staging = mode === "staging";
	const workerName = staging ? "bricks-step-16-worker-staging" : "bricks-step-16-worker";

	const env: Record<string, ReturnType<typeof bindings.text> | ReturnType<typeof bindings.ai> | undefined> = {
		PI_WORKER: bindings.durableObject({ worker: workerName, exportName: "PiWorker" }),
		SDK_WORKER: bindings.durableObject({ worker: workerName, exportName: "SdkWorker" }),
		CASE_FILE: bindings.durableObject({ worker: workerName, exportName: "CaseFileDO" }),
		COORDINATOR: bindings.durableObject({ worker: workerName, exportName: "CoordinatorDO" }),
		REVIEW_DRAFT: bindings.durableObject({ worker: workerName, exportName: "ReviewDraftDO" }),
		OAUTH_STORE: bindings.durableObject({ worker: workerName, exportName: "OAuthStoreDO" }),
		AUTH_STORE: bindings.durableObject({ worker: workerName, exportName: "AuthStoreDO" }),
		OUTREACH_STORE: bindings.durableObject({ worker: workerName, exportName: "OutreachDO" }),
		BRIEF_STORE: bindings.durableObject({ worker: workerName, exportName: "BriefDO" }),

		// Durable handoff/task store (step 16).
		HANDOFF_STORE: bindings.durableObject({ worker: workerName, exportName: "HandoffStoreDO" }),
		MONTHLY_CLOSE: bindings.workflow({
			name: staging ? "bricks-step-16-monthly-close-staging" : "bricks-step-16-monthly-close",
			worker: workerName,
			exportName: "MonthlyClose",
		}),
		DREAM: bindings.workflow({
			name: staging ? "bricks-step-16-dream-staging" : "bricks-step-16-dream",
			worker: workerName,
			exportName: "Dream",
		}),
		// Provider A (Workers AI), used only from src/models/.
		AI: bindings.ai(),
	};

	if (staging) {
		env.LOAD_SEED = bindings.text("1");
		env.OAUTH_DEMO = bindings.text("1");
		env.ALLOW_TEST_BEARER = bindings.text("1");
		env.WEBHOOK_SECRET = bindings.text("step34-staging-load-secret");
		env.CLOSE_COMPANIES = bindings.text("co-demo-shop");
		env.CLOSE_BUDGET_MICRO_USD = bindings.text("100000");
	}

	const schedules = staging
		? []
		: ["0 6 1 * *", "0 7 * * 1", "0 8 * * 1", "0 9 * * 1", "0 3 * * *"];

	return {
		worker: {
			name: workerName,
			compatibilityDate: "2026-12-30",
			entrypoint: "src/index.ts",
			observability: {
				enabled: true,
				traces: {
					enabled: true,
				},
			},
			triggers: schedules.map((schedule) => triggers.scheduled({ schedule })),
			env,
			exports: {
				PiWorker: exports.durableObject({ storage: "sqlite" }),
				SdkWorker: exports.durableObject({ storage: "sqlite" }),
				CaseFileDO: exports.durableObject({ storage: "sqlite" }),
				CoordinatorDO: exports.durableObject({ storage: "sqlite" }),
				ReviewDraftDO: exports.durableObject({ storage: "sqlite" }),
				OAuthStoreDO: exports.durableObject({ storage: "sqlite" }),
				OutreachDO: exports.durableObject({ storage: "sqlite" }),
				BriefDO: exports.durableObject({ storage: "sqlite" }),
				AuthStoreDO: exports.durableObject({ storage: "sqlite" }),
				HandoffStoreDO: exports.durableObject({ storage: "sqlite" }),
				MonthlyClose: exports.workflow({
					name: staging ? "bricks-step-16-monthly-close-staging" : "bricks-step-16-monthly-close",
				}),
				Dream: exports.workflow({
					name: staging ? "bricks-step-16-dream-staging" : "bricks-step-16-dream",
				}),
				HandoffWorkflow: exports.workflow({
					name: staging ? "bricks-step-16-handoff-staging" : "bricks-step-16-handoff",
				}),
			},
		},
	};
});
