# GitHub CLI Workflow

This document describes the **GitHub CLI (`gh`) contributor workflow** for this
repository. It is not documentation for the `agents-repo` product CLI commands.

See `.github/CONTRIBUTING.md` **Required Workflow** for normative rules and the
organization
[branch prefix reference](https://github.com/agents-repo/.github/blob/main/CONTRIBUTING.md#branch-prefix-reference)
for prefix mapping.

User-facing `agents-repo` command documentation lives under `docs/commands/`.
See [commands/init.md](commands/init.md) for the `init` command.

## 0. Bootstrap Local Runtime

```bash
nvm use
# Node 26 no longer bundles Corepack; install it and use the binary next to Node.
NODE_BIN="$(dirname "$(command -v node)")"
npm install -g corepack@0.37.0 && hash -r
"$NODE_BIN/corepack" enable --install-directory "$NODE_BIN" npm
"$NODE_BIN/corepack" prepare npm@12.0.1 --activate
npm --version
npm run env:check
```

## 1. Create Issue

Use the matching issue form under `.github/ISSUE_TEMPLATE/` when available.

```bash
gh issue create --repo agents-repo/cli --title "feat: short description" --body-file <file>
```

Match the issue title prefix to the work category (`fix:`, `feat:`, `chore:`,
`docs:`).

## 2. Create Branch

Choose `<prefix>` from the issue category. Examples:

- `feat/8-install-package`
- `docs/88-update-pr-guidance`

```bash
git checkout main && git pull
git checkout -b "<prefix>/<issue-number>-<slug>"
```

## 3. Push Branch and Open Draft Pull Request

```bash
git commit --allow-empty -m "chore: scaffold draft PR for #<issue-number>"
git push -u origin HEAD

gh pr create --repo agents-repo/cli --draft \
  --base main \
  --title "<type>: short description" \
  --body-file .github/pull_request_template.md
```

Fill in `Closes #<issue-number>` in `## Related Issues`.

## 4. Implement and Validate

```bash
npm run env:check
npm run lint:all
npm run typecheck
npm run test
npm run check:secrets
```

## 5. Mark Ready and Merge (Human Maintainers Only)

After validation passes, the developer manually marks the pull request ready for
review. Agents MUST NOT mark pull requests ready for review or merge to `main`.
