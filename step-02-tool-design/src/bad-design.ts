// ⚠️ A DELIBERATELY BAD tool, kept only for the comparison in DESIGN-COMPARISON.md.
// It is NOT registered anywhere in the server. Do not copy this style.
//
// It does the same job as `delete_note` in server.ts. Count what is wrong with it.
import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

export function registerBadTool(server: McpServer) {
  server.registerTool(
    "do", // vague name: do what?
    {
      // no description at all: the model has to guess what this does
      inputSchema: z.object({
        x: z.any(), // anything goes: a number? a title? an object? the model must guess
        mode: z.string().optional(), // free text instead of an enum: "remove"? "delete"? "del"?
      }),
      // no annotations: the host cannot tell this destroys data, so it may run without asking
    },
    async ({ x, mode }) => {
      if (mode === "remove") {
        // Silent failure: pretends success even when nothing existed.
        return { content: [{ type: "text", text: "ok" }] };
      }
      // Opaque error: tells the model nothing about how to fix its call.
      throw new Error("failed");
    },
  );
}
