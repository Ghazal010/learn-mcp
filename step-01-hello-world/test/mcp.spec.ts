import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// A helper that sends ONE MCP request to our Worker, the same way Claude or ChatGPT would.
// The server answers in "event stream" format ("event: message" then "data: {json}"),
// so we pull the JSON out of the data line.
async function mcp(method: string, params: Record<string, unknown>, id = 1) {
  const response = await exports.default.fetch("http://example.com/mcp", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
    body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
  });
  const text = await response.text();
  const dataLine = text.split("\n").find((line) => line.startsWith("data: "));
  if (!dataLine) throw new Error(`No data line in response (status ${response.status}): ${text}`);
  return JSON.parse(dataLine.slice("data: ".length));
}

describe("tools/list", () => {
  it("lists greet and get_time", async () => {
    const reply = await mcp("tools/list", {});
    const names = reply.result.tools.map((tool: { name: string }) => tool.name).sort();
    expect(names).toEqual(["get_time", "greet"]);
  });
});

describe("greet", () => {
  it("greets by name", async () => {
    const reply = await mcp("tools/call", { name: "greet", arguments: { name: "Ghazal" } });
    expect(reply.result.structuredContent.greeting).toContain("Ghazal");
  });

  it("keeps no state between requests: 20 concurrent calls each get their own name", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `Person-${i}`);
    // Promise.all fires all 20 requests at the same time and waits for every answer.
    const replies = await Promise.all(
      names.map((name, i) => mcp("tools/call", { name: "greet", arguments: { name } }, i + 1)),
    );
    replies.forEach((reply, i) => {
      // Each answer must mention ITS OWN name, and must also belong to ITS OWN request id.
      expect(reply.id).toBe(i + 1);
      expect(reply.result.structuredContent.greeting).toContain(names[i]);
    });
  });

  it("rejects an empty name with a clear error", async () => {
    const reply = await mcp("tools/call", { name: "greet", arguments: { name: "" } });
    expect(reply.result.isError).toBe(true);
  });
});

describe("get_time", () => {
  it("returns the time in the requested timezone", async () => {
    const reply = await mcp("tools/call", { name: "get_time", arguments: { timezone: "Asia/Karachi" } });
    expect(reply.result.structuredContent.timezone).toBe("Asia/Karachi");
  });

  it("defaults to UTC", async () => {
    const reply = await mcp("tools/call", { name: "get_time", arguments: {} });
    expect(reply.result.structuredContent.timezone).toBe("UTC");
  });

  it("returns a recoverable error for an unknown timezone", async () => {
    const reply = await mcp("tools/call", { name: "get_time", arguments: { timezone: "Mars/Base" } });
    expect(reply.result.isError).toBe(true);
    expect(reply.result.content[0].text).toContain("Asia/Karachi");
  });
});
