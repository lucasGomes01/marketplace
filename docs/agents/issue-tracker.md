# Issue tracker: `.ai/tasks` (local markdown)

Work for this repo is tracked as markdown in `.ai/tasks/`, not in GitHub Issues. This is the same backlog the
work protocol in `.ai/README.md` uses, so every skill reads and writes the one list the humans and agents already follow.
The files are written in Portuguese; keep new tickets in Portuguese too.

## Layout

- **`.ai/tasks/BACKLOG.md`**: the ordered index. One table per phase (`| ID | Tarefa | Serviço | Depende | Status |`)
  plus an `## Ideias (pós-MVP)` table (`| ID | Ideia | Status |`) for unprioritised ideas (`I-NN`).
- **`.ai/tasks/T-XXX-<slug>.md`**: the spec of one ticket, created from `.ai/tasks/_template.md`
  (Serviço, Depende de, Status, Objetivo, Critérios de aceite, Testes esperados, Fora de escopo, Notas).
- Status values: `todo` · `doing` · `done` · `idea`. The `Status` in the ticket file and in `BACKLOG.md` must agree.
- IDs: the next free `T-NNN` (sub-steps use a letter suffix, e.g. `T-004b`); ideas use the next free `I-NN`.

## Conventions

- **Create a ticket**: copy `_template.md` to `.ai/tasks/T-NNN-<slug>.md`, fill it in, and add a row to the right
  phase table in `BACKLOG.md` with status `todo`. Per `.ai/README.md`, a new ticket gets human review before coding.
- **Create an idea / unprioritised request**: add a row to the `Ideias (pós-MVP)` table with status `idea`
  (no ticket file until it is promoted to a `T-NNN`; then mark the idea `virou **T-NNN**`).
- **Read a ticket**: read `.ai/tasks/T-NNN-*.md` and its row in `BACKLOG.md`.
- **List open work**: scan `BACKLOG.md` for rows whose status is not `done`.
- **Blocking**: the `Depende` column (and `Depende de:` in the file). A ticket is startable when every dependency is
  `done`; the next one to take is the **first** `todo` in backlog order whose dependencies are `done`.
- **Parent / child**: there is no hierarchy beyond phases; split big work into consecutive `T-NNN` tickets that
  depend on each other, or into lettered sub-tickets (`T-NNNb`).
- **Comment / conversation**: append to `## Notas / decisões tomadas durante a tarefa` in the ticket file.
- **Triage state**: a `- **Triage:** <label>` line under `Status` in the ticket file (see `triage-labels.md`).
- **Close**: set status `done` in both places, tick the acceptance-criteria boxes, and add a short entry to
  `.ai/PROGRESS.md`. Won't-do: set `- **Triage:** wontfix` and note why in Notas.

## When a skill says "publish to the issue tracker"

Create a ticket (or an idea row) as described above.

## When a skill says "fetch the relevant ticket"

Read `.ai/tasks/T-NNN-*.md` for the ID the user names (and its `BACKLOG.md` row).

## Wayfinding operations

Used by `/wayfinder`. Wayfinding scratch work is not backlog work, so it lives apart from `.ai/tasks/`:

- **Map**: `.scratch/<effort>/map.md` (the Notes / Decisions-so-far / Fog body).
- **Child ticket**: `.scratch/<effort>/issues/NN-<slug>.md`, numbered from `01`. A `Type:` line records the type
  (`research`/`prototype`/`grilling`/`task`); a `Status:` line records `claimed`/`resolved`.
- **Blocking**: a `Blocked by: NN, NN` line near the top. Unblocked when every file it lists is `resolved`.
- **Frontier**: open, unblocked, unclaimed files in `.scratch/<effort>/issues/`; lowest number wins.
- **Claim**: set `Status: claimed` and save before any work.
- **Resolve**: append the answer under `## Answer`, set `Status: resolved`, and add a pointer to the map's
  Decisions-so-far. Outcomes that become real work are turned into `T-NNN` tickets in `.ai/tasks/`.
