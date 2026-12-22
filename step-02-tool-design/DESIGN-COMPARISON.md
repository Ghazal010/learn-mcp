# Bad design vs good design: deleting a note

The model never reads your code. It only sees each tool's **name**, **description**, **input schema**
and **annotations**, and later the **result**. So these are the real interface. Below, the same job
(delete a note) designed badly (`src/bad-design.ts`) and well (`delete_note` in `src/server.ts`).

| | Bad: `do` | Good: `delete_note` | Why it matters |
| --- | --- | --- | --- |
| **Name** | `do` | `delete_note` | The model picks tools by name first. A verb plus the thing it acts on is unmistakable. |
| **Description** | none | "PERMANENTLY delete ONE note by id... Only use it when the user clearly asks..." | The description tells the model *when* to call it and *when not to*. With none, the model guesses. |
| **Input** | `x: any`, `mode: string` | `id`: exactly 8 lowercase hex characters | A tight schema rejects a bad call before it runs, and the error says what a good call looks like. |
| **Options** | `mode` is free text | no option needed | Free text means "remove", "delete", "del" and "rm" are all possible. An enum, or no option, leaves one way. |
| **Annotations** | none | `destructiveHint: true`, `idempotentHint: true` | Hosts like Claude and ChatGPT use the hints to ask the user before a destructive call. Without them, nothing warns the user. |
| **Not found** | replies "ok" anyway | error: "No note with id '...', so nothing was deleted. Call list_notes..." | A fake "ok" makes the model tell the user it worked. A clear error lets it recover. |
| **Other failures** | `throw new Error("failed")` | a clear message the model can act on | An opaque error gives the model nothing to fix, so it retries blindly or gives up. |
| **Output** | text "ok" | text summary plus structured `{ deleted: true, id }` | Structured output can be read by the model and by widgets without parsing prose. |

## Why the good version gets called correctly more often

1. **The model can choose it.** The name and description match what users say ("delete the Karachi Foods note").
2. **The model can fill it in.** The schema says exactly what to send, and `list_notes` is the named way to find an id.
3. **A mistake is cheap and fixable.** A wrong id fails with a message that names the next step, instead of a silent "ok".
4. **The user is protected.** The destructive annotation lets the host ask before anything is lost.

A rule of thumb: if a new teammate could not use your tool from its name, description and schema alone,
the model cannot either.
