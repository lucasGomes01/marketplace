# Triage Labels

The skills speak in terms of five canonical triage roles. This repo tracks work in `.ai/tasks/` (see
`issue-tracker.md`), so a role is recorded as a `- **Triage:** <label>` line in the ticket file, right under `Status`.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

Triage is separate from the backlog `Status` (`todo`/`doing`/`done`/`idea`): a ticket can be `todo` and `needs-info`.

Edit the "Label in our tracker" column to match whatever vocabulary you actually use.
