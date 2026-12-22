import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// This function builds a brand-new MCP server. The handler in index.ts calls it ONCE PER REQUEST.
// Because nothing lives outside this function, any copy of the Worker can answer any request.
export function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "1.0.0" });

  // Tool 1: greet. The model reads the description to decide WHEN to call it,
  // and reads the schema to know WHAT to send. So both are written for the model.
  server.registerTool(
    "greet",
    {
      title: "Greet someone",
      description:
        "Return a friendly greeting for a person. Use this when the user asks to greet, " +
        "welcome or say hello to someone by name.",
      inputSchema: z.object({
        name: z.string().min(1).max(100).describe("The name of the person to greet, e.g. 'Ghazal'"),
      }),
      outputSchema: z.object({ greeting: z.string() }),
      // Hints for the client: this tool only reads, never changes anything, and is safe to repeat.
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Welcome to Stockroom.`;
      // Short text for the model to read, plus structured data for programs to read.
      return { content: [{ type: "text", text: greeting }], structuredContent: { greeting } };
    },
  );

  // Tool 2: get_time. Having two tools lets you watch the model CHOOSE between them.
  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Return the current date and time. Optionally give an IANA timezone name such as " +
        "'Asia/Karachi' or 'America/New_York'. Defaults to UTC. Use this when the user asks what time it is.",
      inputSchema: z.object({
        timezone: z
          .string()
          .max(64)
          .optional()
          .describe("IANA timezone name, e.g. 'Asia/Karachi'. Defaults to 'UTC'."),
      }),
      outputSchema: z.object({ timezone: z.string(), formatted: z.string(), utc: z.string() }),
      // The answer changes every second, so this one is NOT idempotent, but it still only reads.
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ timezone }) => {
      const zone = timezone ?? "UTC";
      const now = new Date();
      try {
        // Intl throws a RangeError if the timezone name is not a real one.
        const formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: zone,
          dateStyle: "full",
          timeStyle: "long",
        }).format(now);
        const result = { timezone: zone, formatted, utc: now.toISOString() };
        return { content: [{ type: "text", text: `${formatted} (${zone})` }], structuredContent: result };
      } catch {
        // A clear, recoverable error: it tells the model exactly how to fix its next attempt.
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `Unknown timezone '${zone}'. Use an IANA name like 'Asia/Karachi' or 'America/New_York'.`,
            },
          ],
        };
      }
    },
  );

  return server;
}
