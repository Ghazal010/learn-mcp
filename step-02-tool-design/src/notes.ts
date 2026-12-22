// The notes "database" layer. It knows about KV but nothing about MCP, so the tools stay small.
//
// Why KV and not a variable? Cloudflare may run many copies of this Worker, and may stop any of
// them at any moment. A note kept in a variable would vanish, or exist in only one copy.
// KV is shared by every copy, so a note created through one copy can be read through another.
//
// KV is eventually consistent: a change can take up to a minute to appear in other regions.
// That is fine for notes. Business data moves to Postgres in step 5.

export type NoteSummary = { id: string; title: string; createdAt: string };
export type Note = NoteSummary & { body: string };

const PREFIX = "note:";

// The key's "metadata" holds the small fields (title, date), so listing notes needs ONE KV call,
// not one call per note.
type Metadata = { title: string; createdAt: string };

export async function createNote(kv: KVNamespace, title: string, body: string): Promise<Note> {
  const id = crypto.randomUUID().slice(0, 8); // short ids are easier for a model to copy exactly
  const createdAt = new Date().toISOString();
  const metadata: Metadata = { title, createdAt };
  await kv.put(PREFIX + id, body, { metadata });
  return { id, title, createdAt, body };
}

export async function getNote(kv: KVNamespace, id: string): Promise<Note | null> {
  const { value, metadata } = await kv.getWithMetadata<Metadata>(PREFIX + id);
  if (value === null || !metadata) return null;
  return { id, title: metadata.title, createdAt: metadata.createdAt, body: value };
}

export async function listNotes(
  kv: KVNamespace,
  limit: number,
  cursor?: string,
): Promise<{ notes: NoteSummary[]; nextCursor: string | null }> {
  const page = await kv.list<Metadata>({ prefix: PREFIX, limit, cursor });
  const notes = page.keys.map((key) => ({
    id: key.name.slice(PREFIX.length),
    title: key.metadata?.title ?? "(untitled)",
    createdAt: key.metadata?.createdAt ?? "",
  }));
  return { notes, nextCursor: page.list_complete ? null : page.cursor };
}

// Returns true if a note was deleted, false if there was no such note.
export async function deleteNote(kv: KVNamespace, id: string): Promise<boolean> {
  const existing = await kv.get(PREFIX + id);
  if (existing === null) return false;
  await kv.delete(PREFIX + id);
  return true;
}
