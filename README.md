# Treewalking — local MVP

A working implementation of the **tree-walk UI** paradigm:

> A user states an intent. The model unfolds it into a typed tree. The system
> materializes a UI primitive at every leaf. The human edits the leaves. The
> system folds the tree back into action.

Based on the **Treewalking** specification by Ramon (Mold & Yeast):
**https://content.moldandyeast.com/forage/xx4vwnp3**

This MVP is the **system half** — the renderer, editor, signer, auditor, and
execution view. The **model half** (intent → typed tree) is done by an LLM:
you give an intent, the model writes a `tree.json`, the app renders it.

## Run

```bash
./serve.sh            # → http://localhost:8777
# or:  python3 -m http.server 8777
```

Open the URL. `tree.json` (a sample task) loads automatically — click **Unfold**
to watch it stream in, edit leaves, then sign with the fold button.

> Opening `index.html` directly via `file://` also works, except auto-loading
> `tree.json` (browsers block `fetch` on `file://`). Use **Load JSON** to paste
> a tree instead, or just run the server.

## The two-step workflow

**Step 1:** the system renders, edits, signs, and audits any valid tree.

**Step 2:** give the model an intent, e.g.

> *"Search for more people like Ramon Marc"*

The model acts as the unfolding step (following §6 of the spec), writes the
resulting typed tree to `tree.json`, and you **reload → Unfold** to get a
task-specific UI: every leaf a known widget, defaulted to the tightest credible
value, ready to loosen and sign.

## What's implemented (spec section → here)

| Spec | Implemented |
|------|-------------|
| §4.4 closed leaf vocab | all 7 types: `bool · enum · number · text · list<T> · range · mode` |
| §4.5 rendering contract | one fixed widget per type (Toggle, Pill/Segmented, Stepper, TextInput, ScopeEditor, RangeStepper, three-state ModePill) |
| §4.6 stable serialization | `stableStringify` (sorted keys, content-only hash domain) |
| §5 flow | full state machine: `idle → unfolding → composing → signing → executing → completed` (+ re-unfold) |
| §6.4 streaming | `parsePartialTree` reveals groups incrementally during unfolding |
| §7 UI contract | three regions (intent / tree / action); changed-from-default marking; rationale always shown; weighted fold button; validity gating |
| §8 audit | FNV-1a display hash + SHA-256 tree hash + full `AuditRecord` |
| §3.8 observable execution | live evidence stream referencing leaves by `id` (`group.leaf:mode{scopes}`), scope counters, abort |

> Note: the execution phase is **simulated** — it replays the signed contract as
> observable evidence; it does not run a live agent. The point of the MVP is the
> unfold → compose → sign loop and the audit artifact it produces.

## Files

- `index.html` — the entire app (zero dependencies, vanilla JS).
- `tree.json` — the tree the model unfolds for the current intent. **This is the file Step 2 rewrites.**
- `test.mjs` — headless lifecycle test (`npm i jsdom && node test.mjs`).
- `serve.sh` — static server helper.

## Authoring a `tree.json` (the model contract, §6)

A tree is `{ intent, summary, root, meta? }`. Every leaf carries
`{ id, label, type, value, default, rationale }` plus per-type fields
(`options`, `min/max/step/unit`, `itemType`, `scopes/scopeKind/scopePlaceholder`).
Optional top-level `foldVerb` ("Sign & dispatch", "Publish", "Issue key", …)
picks the contract idiom for the fold button. Default every leaf to the
tightest credible value; omit anything the task doesn't need.

---

Spec & concept © Ramon / Mold & Yeast — https://content.moldandyeast.com/forage/xx4vwnp3
