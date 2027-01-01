# PBAC LLM Wiki

An [LLM Wiki](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) for this project.
**You explore; the LLM maintains.** Raw sources stay immutable; this wiki is the compiled,
cross-linked knowledge layer that agents and people read before touching the codebase.

Start at [`index.md`](index.md).

## Layout

| Path | Purpose |
|---|---|
| `index.md` | Master entity list — navigate to any entity from here |
| `entities/concepts/` | Concepts, architecture, domain rules, decisions |
| `entities/tools/` | Tools, libraries, services, external systems |
| `entities/people/` | People and roles (only when relevant) |
| `raw/` | Immutable raw source dump / source index |
| `contradiction_log.md` | Conflicts between pages or sources, awaiting resolution |
| `weekly_digest/` | Periodic compiled digests |

## Maintenance rules

- **Prefer updating an existing page** over creating a new one.
- Keep each entity page under ~500 words and end with
  `Last updated: YYYY-MM-DD | Sources: <links or repo paths>`.
- Preserve all existing information; only add or correct.
- **Never silently overwrite a conflict.** Mark it inline
  `⚠️ CONFLICT: <old claim> vs <new claim>` and add a row to `contradiction_log.md`.
- Never edit files in `raw/` after they are added; add a new raw file instead.
- Every entity page links back to the sources it came from (repo paths and/or URLs).
- GitHub commit history is the wiki changelog: commit wiki updates with a clear message.

## Prompt contract

```text
Maintain this as an LLM wiki. From the new sources provided, update existing Markdown
pages, create only necessary new pages, preserve all citations and source links, flag any
contradictions with existing knowledge, and output a structured change log showing:
pages updated, new pages created, contradictions found, and open questions.
```

### Ingest a source

Extract key entities (one per line with a 2-sentence description), key claims with
confidence (high/medium/speculative), connections to existing topics, contradictions with
existing pages, and suggested entity page updates (`ENTITY_NAME | UPDATE_TEXT`).

### Compile an entity page

Update the target page from new information: preserve existing content, flag conflicts,
keep under 500 words, end with `Last updated: YYYY-MM-DD | Sources: ...`.

### Lint / contradiction check (weekly or before releases)

Review related pages for factual contradictions, duplicate information to merge, outdated
claims, and missing cross-links. Format: `ISSUE | PAGE | SUGGESTED FIX`.

### Query

Answer questions from the wiki with a direct answer, supporting evidence with page
citations, gaps, and suggested reading to fill them.

## Cadence

- **On change:** when a PR changes architecture, domain rules, or tooling, update the
  relevant entity page in the same PR (or a follow-up docs PR).
- **Weekly:** dump new reads/decisions into `raw/`, compile updates, lint for
  contradictions, publish a digest in `weekly_digest/`.
