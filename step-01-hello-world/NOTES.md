# Step 01 notes

**Live MCP URL:** _(fill in after `npm run deploy`: `https://learn-mcp-step-01.<your-subdomain>.workers.dev/mcp`)_

A minimal remote MCP server on Cloudflare Workers with two tools, `greet` and `get_time`.

## Files

- `src/index.ts`: the Worker entry point. It creates the MCP handler once and sends `/mcp` requests to it.
- `src/server.ts`: `createServer()`, which builds a new MCP server with both tools. Called once per request.
- `test/mcp.spec.ts`: tests that run inside the Workers runtime, including 20 concurrent `greet` calls.
- `wrangler.jsonc`: the Worker's name, entry file and compatibility date.
- `tsconfig.json`, `test/tsconfig.json`: type-checking settings (TypeScript checks only, Wrangler bundles).
- `vitest.config.ts`: connects Vitest to the Workers runtime.

## Run, test and deploy

```bash
cd step-01-hello-world
npm install
npm run typecheck   # generates types, then checks the code
npm test            # 7 tests, all inside the Workers runtime
npm run dev         # local server at http://localhost:8787 (MCP endpoint: /mcp)
npm run deploy      # publishes to your Cloudflare account (needs `npx wrangler login` first)
```

## Why the server is created inside a factory

`createMcpHandler(createServer)` calls `createServer()` for every request, so each request gets a fresh
server and nothing is remembered between requests. Any copy of the Worker anywhere can answer any
request. Anything that must last between calls belongs in a store (KV, D1, Neon or a Durable Object),
never in a variable.

## What I would do differently next time

_(write this yourself after you finish the step)_
