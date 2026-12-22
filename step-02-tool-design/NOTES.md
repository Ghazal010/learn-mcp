# Step 02 notes

**Live MCP URL:** _(fill in after `npm run deploy`: `https://learn-mcp-step-02.<your-subdomain>.workers.dev/mcp`)_

A notes server for Stockroom's sales reps: `list_notes`, `get_note`, `create_note`, `delete_note`,
stored in Cloudflare Workers KV (binding `NOTES`). Built from the step 01 code.

## Files

- `src/index.ts`: Worker entry point (unchanged idea from step 01).
- `src/server.ts`: the four tools, with names, descriptions, schemas, annotations and errors.
- `src/notes.ts`: the only file that talks to KV. Titles and dates go in KV key metadata, so listing is one call.
- `src/bad-design.ts`: a deliberately bad tool, never registered. For the comparison only.
- `DESIGN-COMPARISON.md`: why the good design gets called correctly more often.
- `test/mcp.spec.ts`: 10 tests inside the Workers runtime (KV, errors, 20 concurrent creates, annotations).

## Run, test and deploy

```bash
cd step-02-tool-design
npm install
npm run typecheck
npm test
npm run dev      # local server, MCP endpoint at http://localhost:8787/mcp (local KV is simulated)
npm run deploy   # creates the KV namespace the first time, then publishes
```

## Why KV and not a variable

Cloudflare may run many copies of the Worker and may stop any of them. A note kept in a variable would
disappear or exist in only one copy. KV is shared by every copy. It is eventually consistent (a change can
take up to a minute to reach other regions), which is fine for notes.

## How hosts use the annotations

`readOnlyHint` tells a host a tool only reads, so it can run without asking. `destructiveHint` tells it
a tool can lose data, so it should ask the user first. They are hints, not guarantees, and each host
decides what to do with them, so also test what Claude and ChatGPT really do with `delete_note`.

## Known limit

There is no sign-in yet, so every visitor to the URL shares the same notes. Step 4 adds users and companies.
Do not put real customer data in this server until then.

## What I would do differently next time

_(write this yourself after you finish the step)_
