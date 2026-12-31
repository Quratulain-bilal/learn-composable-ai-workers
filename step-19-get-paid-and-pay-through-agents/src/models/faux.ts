// Recorded-answer helpers for tests: the faux provider's message builders,
// re-exported so no test imports a model client directly (rail 2). Tests
// never call a model; these only shape the answers that were recorded.
export { fauxAssistantMessage, fauxText, fauxToolCall } from "@earendil-works/pi-ai";
