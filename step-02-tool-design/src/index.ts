import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server";

// Created ONCE, when the Worker starts. We hand it the factory function (not a server),
// so the handler builds a fresh server for every request. No state is kept between requests.
const mcp = createMcpHandler(createServer, { route: "/mcp" });

export default {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);

    // All MCP traffic from Claude or ChatGPT arrives at /mcp.
    if (pathname === "/mcp") return mcp(request, env, ctx);

    // A friendly page if a person opens the Worker's address in a browser.
    if (pathname === "/") {
      return new Response("learn-mcp step 02 is running. The MCP endpoint is /mcp.\n");
    }

    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
