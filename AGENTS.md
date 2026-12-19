<!-- Generated: .cursor/rules/agents-cli.mdc. Run npm run sync:ide-instructions -->

# CLI Project Guidelines

## Project Purpose

This repository contains the official CLI for installing and managing
agents-repo packages from the registry (`npx agents-repo`).

The project is AI-first. Contributors and coding agents are expected to keep
implementation, workflows, and documentation aligned so tasks can be completed
without relying on undocumented tribal knowledge.

## Primary References

Before making any change, agents MUST consult the relevant source-of-truth
docs/specs first.

Mandatory for all changes:

- `README.md`
- `docs/development.md`
- `docs/testing.md`
- `docs/ARCHITECTURE.md`
- `docs/AGENT_SKILLS.md`
- `docs/CLI_WORKFLOW.md`
- `docs/AI_GUIDELINES.md`
- `specs/` (when behavior is normative)
- `.github/CONTRIBUTING.md`
- `.github/pull_request_template.md`

Mandatory before structural or architectural changes:

- `docs/architecture/ddd-decision.md`

If a change alters local setup, contributor workflow, review expectations,
validation commands, architecture, or project structure, update the affected
docs/specs in the same change.

If code and docs/specs disagree, resolve the mismatch in the same change by
updating docs/specs or aligning implementation.

## Organization workspace and registry skills

Shared planning/review registry packages install in
**[agents-repo/.github](https://github.com/agents-repo/.github)** only. Open
[agents-repo.code-workspace](https://github.com/agents-repo/.github/blob/main/agents-repo.code-workspace)
from the `.github` sibling clone. See
[org-workspace-and-agents.md](https://github.com/agents-repo/.github/blob/main/docs/org-workspace-and-agents.md).

**Issues** for CLI work: open on **this** repository (`agents-repo/cli`), not on
`.github`.

This repository **dogfoods the CLI tool** (not a repo-root catalog):

```bash
npm run build
npm run agents:verify          # verify command via dist/
npm run agents:verify:org      # sibling ../.github/agents.json
npm run agents:install         # any config path via run-published helper
```

See [docs/AGENT_SKILLS.md](docs/AGENT_SKILLS.md) for install target paths.

## Architectural Decisions

Do NOT change module boundaries or project structure without updating
`docs/architecture/ddd-decision.md` in the same pull request.

## Code Expectations

- Prefer small, targeted changes over broad rewrites.
- Preserve the TypeScript + Node ESM structure.
- Favor deterministic CLI behavior over clever abstractions.
- Avoid adding dependencies unless they clearly reduce maintenance cost.

## Shared scripts and static analysis

Before editing `scripts/sync-ide-instructions.mjs` or other copies shared across
platform repos, read the
[org AI static-analysis guide](https://github.com/agents-repo/.github/blob/main/docs/ai-static-analysis-patterns.md)
and run `npm run dup:check` when duplication risk is high (also enforced in PR baseline CI).

## Validation

Before handing off work, run the relevant subset of:

1. `npm run env:check`
2. `npm run lint:all`
3. `npm run test`
4. `npm run typecheck`
5. `npm run check:secrets`

See `docs/testing.md` for test conventions.

If a command cannot be run, explicitly say why in the handoff.

Local handoff keeps this full set. PR baseline CI path-filters Chrome/`slides:check`
only (no `agents:verify` in this repo). Optional `compat-node22` and `compat-node26` are not required
check. See the organization
[PR baseline extras (path filters)](https://github.com/agents-repo/.github/blob/main/CONTRIBUTING.md#pr-baseline-extras-path-filters)
and [docs/ci.md](https://github.com/agents-repo/.github/blob/main/docs/ci.md).

## Pre-ready handoff

Before handoff on a task branch, agents MUST complete the organization
[Pre-ready agent handoff](https://github.com/agents-repo/.github/blob/main/CONTRIBUTING.md#pre-ready-agent-handoff)
norm, run the **Validation** commands above, perform a self-review, and update
the **draft** PR with evidence. Agents MUST NOT mark pull requests ready for
review. After editing `.cursor/rules/agents-cli.mdc`, run
`npm run sync:ide-instructions`.

## Documentation Standard

Any user-facing behavior, contributor workflow, architectural decision, or AI
workflow change MUST be documented.

## Pull Requests

Use `.github/pull_request_template.md`. See
[CONTRIBUTING.md — Required Workflow](.github/CONTRIBUTING.md#required-workflow)
and [issue/PR templates](.github/CONTRIBUTING.md#before-you-start).

## Required Workflow (Task Start)

Follow `.github/CONTRIBUTING.md` **Required Workflow** (issue form →
`chore/<issue>-<slug>` branch → draft PR before implementation). Agents MUST
NOT push to `main`, merge PRs into `main`, or mark pull requests ready for
review.

## Path-scoped instructions

Edit additional `.cursor/rules/*.mdc` files with `copilotInstructionsFile` and
`globs`; run `npm run sync:ide-instructions` to generate
`.github/instructions/*.instructions.md` for GitHub Copilot. Do not duplicate
those bodies here.

## Default Branch Integration (Agents)

Agents MUST NOT merge or push to `main`. Integration is human-only after review.

## GitHub Communication (gh CLI)

Prefer `gh` for issues and draft PRs. See `.github/CONTRIBUTING.md`.

## Cursor Cloud environment

See [agents-repo/.github docs/cursor-cloud.md](https://github.com/agents-repo/.github/blob/main/docs/cursor-cloud.md).
Cloud Agent builds run `.cursor/install.sh` then `HUSKY=0 npm ci`. Do not start
long-running servers from `install`.

After editing `.cursor/rules/agents-cli.mdc` or path-scoped rules, run
`npm run sync:ide-instructions`.
