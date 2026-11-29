# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

This is a **single-context** repo, but its domain docs live in `.ai/` (the project's agent memory, in Portuguese),
not in a root `GLOSSARY.md` / `docs/adr/`. Don't create those; use the files below.

## Before exploring, read these

- **Glossary**: the `## Glossário` table in `.ai/context/product.md`.
- **ADRs**: `.ai/decisions/ADR-NNN-<slug>.md`. Read the ADRs that touch the area you're about to work in.
- Also relevant: `.ai/context/architecture.md` (services, ports, databases), `.ai/context/events.md`
  (Kafka topics and event contracts, the source of truth) and `.ai/context/conventions.md`.

If any of these don't cover what you need, **proceed silently**. Don't flag their absence.

## Writing domain docs

When `/domain-modeling` (or a skill that reaches it) resolves a term or a decision:

- **New / changed term** → add or edit a row in the `## Glossário` table of `.ai/context/product.md`
  (`| Termo | Significado |`).
- **New decision** → a new `.ai/decisions/ADR-NNN-<slug>.md` with the next free number, following the existing format
  (`# ADR-NNN — Título`, `- **Data:**`, `- **Status:**`, then `## Contexto`, decision and consequences). Write in Portuguese.

## Use the glossary's vocabulary

When your output names a domain concept (in a ticket title, a refactor proposal, a hypothesis, a test name), use the
term as defined in the glossary. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project
doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-005 (outbox transacional), but worth reopening because…_
