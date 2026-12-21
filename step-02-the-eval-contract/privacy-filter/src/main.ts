import { createServer } from "node:http";
import { detectText, DetectRequestSchema, DetectResponseSchema, warm } from "./detect.ts";

/**
 * The filter service: one request shape (text in, labelled spans out),
 * validated with Zod on the way in and on the way out. Beside the Worker
 * in a Cloudflare Container; the Worker calls it and fails closed when it
 * does not answer.
 */

const port = Number(process.env.PORT ?? 7860);

const server = createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("ok");
    return;
  }
  if (req.method !== "POST" || req.url !== "/detect") {
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not found" }));
    return;
  }
  let body = "";
  for await (const chunk of req) body += chunk;
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    res.writeHead(400, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "body is not JSON" }));
    return;
  }
  const request = DetectRequestSchema.safeParse(parsed);
  if (!request.success) {
    res.writeHead(400, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "bad request", issues: request.error.issues }));
    return;
  }
  try {
    const spans = await detectText(request.data.text, request.data.threshold);
    const response = DetectResponseSchema.parse({
      model: process.env.PRIVACY_FILTER_MODEL ?? "openai/privacy-filter",
      spans,
    });
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(response));
  } catch (error) {
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: error instanceof Error ? error.message : "detect failed" }));
  }
});

await warm();
server.listen(port, () => {
  console.log(`privacy filter listening on :${port}`);
});
