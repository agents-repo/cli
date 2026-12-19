# Development Workflow

## Required Workflow

Before local implementation, follow `.github/CONTRIBUTING.md` **Required
Workflow**:

1. Open a tracking issue from `.github/ISSUE_TEMPLATE/`.
2. Create a branch named `<prefix>/<issue-number>-<slug>` from latest `main`.
3. Push a scaffolding commit if needed, then open a draft pull request before
   implementation commits (`gh pr create --draft`).
4. After validation passes, the developer manually marks the pull request ready
   for review.

See [CLI_WORKFLOW.md](CLI_WORKFLOW.md) for `gh` command examples.

## Toolchain

**Published support:** `package.json` `engines.node`
(`>=22.12.0 <25.0.0 || >=26.0.0 <27.0.0`) is the contract npm uses when you add
`agents-repo` as a dependency or run `npx agents-repo`. Supported Node.js LTS
release lines are **22.x**, **24.x**, and **26.x** (minimum patch **22.12.0**,
driven by `commander@^15`). Node 25 is intentionally excluded.

**Developing this repository:** `.nvmrc` recommends a pinned Node **24.x** patch for
contributors; `npm run env:check` requires a Node version that satisfies `engines.node`, npm major
match with `packageManager`, and warns when your Node patch differs from `.nvmrc` on the same
major. You may develop on Node **22.x**, **24.x**, or **26.x** when they satisfy `engines.node`.

```bash
# Node 26 no longer bundles Corepack; install it and use the binary next to Node.
NODE_BIN="$(dirname "$(command -v node)")"
npm install -g corepack@0.37.0 && hash -r
"$NODE_BIN/corepack" enable --install-directory "$NODE_BIN" npm
"$NODE_BIN/corepack" prepare npm@12.0.1 --activate
npm ci
```

### Cursor Cloud

Cloud Agents use `.cursor/environment.json` and `.cursor/install.sh` (same
pinned Node/npm, then `HUSKY=0 npm ci`). `/exec-daemon/node` (Node 22) may
precede nvm on `PATH`; prepend the pinned Node bin before `npm run env:check`
and other scripts. See the **Cursor Cloud environment** section in
`.github/copilot-instructions.md`.

npm 12, Corepack, and install-script approvals apply to **this repo’s** contributor workflow.
Consumers installing the published CLI typically only need a supported Node version.

### Install script approvals (npm 12)

npm 12 requires explicit approval for dependency install scripts. Approved
packages are listed in `package.json` `allowScripts`. CI verifies no unreviewed
scripts remain after `npm ci`.

When a dependency introduces install scripts:

```bash
npm install-scripts ls
npm install-scripts approve <name>@<version>
```

Commit the resulting `allowScripts` update with your dependency change.

Install support adds runtime dependencies `adm-zip` and `gray-matter` (plus
`@types/adm-zip` for development). Neither package requires install-script
approval in the current npm 12 lockfile (`allowScripts` remains empty).

## Local Validation

Run these checks before agent handoff and before a human marks the pull request
ready for review (agents: see the organization's
[Pre-ready agent handoff](https://github.com/agents-repo/.github/blob/main/CONTRIBUTING.md#pre-ready-agent-handoff)):

```bash
npm run env:check
npm run lint:all
npm run typecheck
npm run test
npm run check:secrets
```

`lint:all` includes `lint:workflows` ([actionlint](https://github.com/rhysd/actionlint)
on `.github/workflows/`) and `check:docs-sync`. The docs-sync check compares
`docs/commands/` filenames, `docs/npm-cli-parity.md` aliases, Commander
`src/modules/cli/presentation/*Command.ts` registrations (and
`createCliProgram.ts` `register*Command` count), and webapp
`src/content/docs/**/cli-commands.md` command/alias tables (English plus
`es`, `pt-br`, `pt-pt`). **Failures** apply to in-repo CLI inventory only;
webapp matrix/alias drift is reported as **warnings** so PR baseline is not
blocked when webapp `main` lags a new CLI command.

Webapp root resolution (first match): `--webapp-root`,
`AGENTS_REPO_WEBAPP_ROOT`, then `../webapp` relative to this repository.
Clone [agents-repo/webapp](https://github.com/agents-repo/webapp) as a sibling,
or set the env var. PR baseline checks out webapp `main` into `.ci-webapp/`
and sets `AGENTS_REPO_WEBAPP_ROOT`. Run `npm run check:docs-sync` on its own
when iterating on command docs.

When adding or removing a command or alias, update Commander registration,
`docs/commands/<name>.md`, `docs/npm-cli-parity.md`, and every webapp
`cli-commands.md` locale in the same change or an immediate follow-up.

Run `npm run lint:workflows` before pushing workflow
changes. See the organization
[GitHub Actions workflow linting](https://github.com/agents-repo/.github/blob/main/CONTRIBUTING.md#github-actions-workflow-linting)
norm. When bumping `ACTIONLINT_VERSION` in `scripts/lint-workflows.mjs`, replace
`scripts/actionlint_<version>_checksums.txt` with the matching file from the
[actionlint GitHub release](https://github.com/rhysd/actionlint/releases) and
remove the previous version's checksums file. Keep the same pin across
organization repositories.

PR baseline CI always uses Node 24 from `.nvmrc` for the required `baseline`
job. Chrome/`slides:check` and `agents:verify` are path-filtered extras. npm
lockfiles do **not** trigger `agents:verify`. Optional `compat-node22` and
`compat-node26` cover `engines.node` when `.nvmrc`, npm lockfiles, or the
pinned Node setup action change. Release validate also runs Node 22 and Node 26. See
[PR baseline extras (path filters)](https://github.com/agents-repo/.github/blob/main/CONTRIBUTING.md#pr-baseline-extras-path-filters).

For local CLI binary testing after code changes:

```bash
npm run build
node dist/bin/agents-repo.js --version
```

Pre-commit hooks run `npm run lint:all`, `npm run test:sync`, and
`npm run sync:ide-instructions -- --check` through Husky.

## SonarQube Cloud

For recurring ESLint/Sonar patterns and local duplication checks, see the
[org AI static-analysis guide](https://github.com/agents-repo/.github/blob/main/docs/ai-static-analysis-patterns.md)
(`npm run dup:check` runs in PR baseline CI; use `npm run dup:check:baseline` to refresh
`.jscpd-baseline.json` after intentional deduplication).

Automatic Analysis reads [`.sonarcloud.properties`](../.sonarcloud.properties)
on each push to the default branch or a pull request branch. It does **not**
read `sonar-project.properties` (that filename is for CI-based analysis).

`sonar.sources` and `sonar.tests` must be disjoint directory lists (no
wildcards). `sonar.sources` is `src,scripts,docs,specs` — not `.` — so
`test/` and `tests/` are not nested under sources. Do not set `sonar.sources`
to `.` while `sonar.tests` lists nested directories; Automatic Analysis fails
with “Source and test paths overlap”.

Coverage report paths (`sonar.javascript.lcov.reportPaths`) and other external
analyzer reports are unsupported under Automatic Analysis. Do not add them
while Automatic Analysis is on.

## Project Layout

```text
src/
  bin/           # CLI entrypoint (compiled to dist/)
  modules/       # DDD modules (cli, config, registry, install, target)
specs/           # Normative CLI contracts
test/            # node:test tooling script tests
tests/           # Vitest tests (async spawn when subprocess tests use local HTTP)
scripts/         # Validation and sync scripts
docs/            # Contributor and architecture docs
```

Test conventions are documented in [testing.md](testing.md).

## npm publishing

Maintainers: see [npm-publishing.md](npm-publishing.md) for npm org setup,
trusted publishing from GitHub Actions, and release verification.
