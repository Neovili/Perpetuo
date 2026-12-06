# Perpetuo
Open-source multi-agent platform for structured citizen deliberation on the societal readiness of emerging technologies

Perpetuo combines scenario building, backcasting and visioning with a 
systemic assessment framework, made accessible to non-experts through 
AI agent facilitation. It is designed as reusable democratic 
infrastructure for technology governance, deployable by any European 
community.

---

## Why Perpetuo

Emerging technologies, from AI systems to advanced materials, are 
reshaping society faster than governance frameworks can adapt. Existing 
civic technology platforms excel at discussion structuring and opinion 
aggregation, but none provide citizens with structured methods to assess 
*where and how* to intervene in complex technological systems for 
maximum societal benefit.

Perpetuo addresses this gap by integrating two validated frameworks:
the European Commission's Foresight Menu and Donella Meadows' 
12 leverage points, operationalised together for the first time in an 
open-source, AI-facilitated citizen engagement context.

---

## The Four Agents

| Agent | Role |
|---|---|
| **Facilitator** | Guides citizens through foresight exercises (horizon scanning, scenario building, backcasting, visioning) |
| **Evidence Synthesiser** | Retrieves and maps information to Meadows' 12 leverage points |
| **Accessibility Mediator** | Adapts complexity, modality and framing to participant cognitive profile |
| **Bias Monitor** | Audits deliberation quality across discursive and perceptual dimensions |

All agent actions are provenance-tracked using W3C PROV. Every output 
carries full metadata: model version, prompt context, and decision 
rationale.

---

## Deliverables

1. **SRL Protocol** — open Societal Readiness Level specification in 
JSON-LD (CC0), structured around Meadows' 12 leverage points
2. **Agent Framework** — modular multi-agent system in Python/TypeScript 
(AGPL-3.0)
3. **Citizen Interface** — progressive web application (WCAG 2.1 AA)
4. **Deliberation Dataset Schema** — open schema for deliberation data 
(CC-BY-SA 4.0), enabling future research on cognitive diversity and 
technology governance

---

## Tech Stack

- **Backend:** Python
- **Frontend:** TypeScript
- **Agent infrastructure:** OASIS framework (CAMEL-AI)
- **Provenance tracking:** W3C PROV-DM
- **Data serialisation:** JSON-LD
- **Licence:** AGPL-3.0

**MVP back end (pilot, December 2026 to March 2027):** the first citizen interface (five screens, fixed texts, no AI yet) runs on a small TypeScript back end with SQLite. The Python agent framework will connect to it through the same database and the agent log described below. How to run it: [docs/RUNNING.md](docs/RUNNING.md). Screen specification and decisions: [docs/spec.md](docs/spec.md).

---

## Agent log

Every text a participant sees that is not fixed in advance (today the simpler version of the briefing, later the agent summaries) is one record in the `texts` table of the database. A participant only sees a text once its status is `approved` or `edited`.

| Field | Meaning |
|---|---|
| `id` | Record number |
| `kind` | `simpler_briefing` or `group_summary` |
| `author_type` | `human` or `agent` |
| `author` | Who wrote it, for human texts |
| `model_name`, `model_version` | The model that wrote it, for agent texts |
| `prompt` | The prompt sent to the model |
| `output` | The text as written |
| `final_text` | The corrected text, when the approver edited it |
| `status` | `pending`, `approved`, `edited` or `rejected` (see below) |
| `approver` | Who made the decision |
| `decided_at` | When the decision was made |
| `created_at` | When the record was created |
| `meta` | Any extra details, as JSON |

The four statuses:

- `pending`: written and waiting for a decision. Participants don't see it.
- `approved`: shown to participants as written.
- `edited`: the approver corrected it. Participants see `final_text`.
- `rejected`: never shown.

Decisions are recorded with `scripts/texts.ts` (see [docs/RUNNING.md](docs/RUNNING.md)). The export includes the whole log.

---

## Status

Perpetuo is currently in early development. This repository is the 
project home for the NGI Zero Commons Fund application (April 2026).

---

## Team

**NEOVILI** (Lausanne) — sustainability consultancy specialising in 
systems-based approaches, EU regulatory frameworks, and foresight 
methodology. Lead on SRL protocol design, foresight method adaptation, 
and project coordination.

**Nikita Karpachev** — Computer Science student at EPFL, contributing 
to front-end development and citizen interface implementation.

External technical developer — agent framework architecture, W3C PROV 
integration, and backend development.

PhD researcher in industrial ecology, University of Bordeaux — 
deliberation dataset schema design and systems thinking validation.

---

## Licence

This project is licensed under the GNU Affero General Public License 
v3.0. See [LICENSE](LICENSE) for details.

The SRL Protocol specification is released under CC0 (public domain).
The deliberation dataset schema is released under CC-BY-SA 4.0.

---

## Contact

NEOVILI — [www.neovili.com](https://www.neovili.com)  
Project wiki: [github.com/neovili/perpetuo/wiki](https://github.com/neovili/perpetuo/wiki)
