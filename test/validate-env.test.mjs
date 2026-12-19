import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import semver from 'semver';
import { satisfiesEngineWithoutSemver } from '../scripts/lib/engine-range-without-semver.mjs';

const execFileAsync = promisify(execFile);
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const VALIDATE_ENV_SCRIPT = path.join(REPO_ROOT, 'scripts', 'validate-env.mjs');
const DEFAULT_ENGINES_NODE = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'),
).engines.node;

const currentNode = process.version.replace(/^v/, '');
const currentNodeMajor = currentNode.split('.')[0];

function makeTempRepo({ nvmrc, packageManager, enginesNode = DEFAULT_ENGINES_NODE }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cli-validate-env-'));
  const scriptsDir = path.join(dir, 'scripts');
  const libDir = path.join(scriptsDir, 'lib');
  fs.mkdirSync(libDir, { recursive: true });
  fs.copyFileSync(VALIDATE_ENV_SCRIPT, path.join(scriptsDir, 'validate-env.mjs'));
  fs.copyFileSync(
    path.join(REPO_ROOT, 'scripts', 'lib', 'engine-range-without-semver.mjs'),
    path.join(libDir, 'engine-range-without-semver.mjs'),
  );
  fs.writeFileSync(path.join(dir, '.nvmrc'), `${nvmrc}\n`, 'utf8');
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify(
      {
        name: 'validate-env-test',
        packageManager,
        engines: { node: enginesNode },
      },
      null,
      2,
    ),
    'utf8',
  );
  return dir;
}

async function runValidateEnv(cwd, { withoutInstalledDeps = false, ...env } = {}) {
  const childEnv = { ...process.env, ...env };
  if (withoutInstalledDeps) {
    delete childEnv.NODE_PATH;
  } else {
    childEnv.NODE_PATH = path.join(REPO_ROOT, 'node_modules');
  }
  return execFileAsync('node', ['scripts/validate-env.mjs'], {
    cwd,
    env: childEnv,
  });
}

const tempRepos = [];

afterEach(() => {
  while (tempRepos.length > 0) {
    fs.rmSync(tempRepos.pop(), { recursive: true, force: true });
  }
});

describe('validate-env', () => {
  it('published engines.node union range matches semver fallback and excludes Node 25', () => {
    const cases = [
      ['22.12.0', true],
      ['24.18.0', true],
      ['26.15.1', true],
      ['23.5.0', true],
      ['22.11.0', false],
      ['25.0.0', false],
      ['27.0.0', false],
    ];
    for (const [version, expected] of cases) {
      assert.equal(
        semver.satisfies(version, DEFAULT_ENGINES_NODE),
        expected,
        `semver for ${version}`,
      );
      assert.equal(
        satisfiesEngineWithoutSemver(version, DEFAULT_ENGINES_NODE),
        expected,
        `fallback parser for ${version}`,
      );
    }
  });
  it('exits 1 when node does not satisfy engines.node', async () => {
    const incompatibleEngines =
      currentNodeMajor === '22' ? '24.18.0' : '22.0.0';
    const repo = makeTempRepo({
      nvmrc: currentNode,
      packageManager: 'npm@12.0.1',
      enginesNode: incompatibleEngines,
    });
    tempRepos.push(repo);

    await assert.rejects(
      () => runValidateEnv(repo, { npm_config_user_agent: 'npm/12.0.1' }),
      (error) => {
        assert.match(String(error.stderr), /Node version mismatch/);
        return true;
      },
    );
  });

  it('exits 1 on npm major mismatch', async () => {
    const repo = makeTempRepo({
      nvmrc: currentNode,
      packageManager: 'npm@11.0.0',
    });
    tempRepos.push(repo);

    await assert.rejects(
      () => runValidateEnv(repo, { npm_config_user_agent: 'npm/12.0.1' }),
      (error) => {
        assert.match(String(error.stderr), /npm major mismatch/);
        return true;
      },
    );
  });

  it('warns on patch mismatch but exits 0', async () => {
    const repo = makeTempRepo({
      nvmrc: `${currentNodeMajor}.99.99`,
      packageManager: 'npm@12.0.1',
    });
    tempRepos.push(repo);

    const { stdout, stderr } = await runValidateEnv(repo, {
      npm_config_user_agent: 'npm/12.0.2',
    });

    assert.match(String(stderr), /Node patch differs/);
    assert.match(String(stderr), /npm patch differs/);
    assert.match(stdout, /satisfy repository requirements/);
  });

  it('passes when engines allow current node but nvmrc recommends another major', async () => {
    const recommendedNvmrc =
      currentNodeMajor === '24' ? '22.12.0' : '24.18.0';
    const repo = makeTempRepo({
      nvmrc: recommendedNvmrc,
      packageManager: 'npm@12.0.1',
      enginesNode: DEFAULT_ENGINES_NODE,
    });
    tempRepos.push(repo);

    const { stdout, stderr } = await runValidateEnv(repo, {
      npm_config_user_agent: 'npm/12.0.1',
    });

    if (recommendedNvmrc.split('.')[0] !== currentNodeMajor) {
      assert.match(String(stderr), /Node major differs from recommended/);
    }
    assert.match(stdout, /satisfy repository requirements/);
  });

  it('passes without node_modules when engines.node uses comparator ranges', async () => {
    const repo = makeTempRepo({
      nvmrc: currentNode,
      packageManager: 'npm@12.0.1',
      enginesNode: '>=22.12.0 <27.0.0',
    });
    tempRepos.push(repo);

    const { stdout } = await runValidateEnv(repo, {
      npm_config_user_agent: 'npm/12.0.1',
      withoutInstalledDeps: true,
    });

    assert.match(stdout, /satisfy repository requirements/);
  });

  async function assertRejectsWithoutInstalledDeps(enginesNode, message) {
    const repo = makeTempRepo({
      nvmrc: currentNode,
      packageManager: 'npm@12.0.1',
      enginesNode,
    });
    tempRepos.push(repo);

    await assert.rejects(
      () =>
        runValidateEnv(repo, {
          npm_config_user_agent: 'npm/12.0.1',
          withoutInstalledDeps: true,
        }),
      (error) => {
        assert.match(String(error.stderr), message);
        return true;
      },
    );
  }

  it('passes without node_modules when engines.node uses || ranges', async () => {
    const repo = makeTempRepo({
      nvmrc: currentNode,
      packageManager: 'npm@12.0.1',
      enginesNode: DEFAULT_ENGINES_NODE,
    });
    tempRepos.push(repo);

    const { stdout } = await runValidateEnv(repo, {
      npm_config_user_agent: 'npm/12.0.1',
      withoutInstalledDeps: true,
    });

    assert.match(stdout, /satisfy repository requirements/);
  });

  it('exits 1 without node_modules when || engines.node excludes current node', async () => {
    const incompatibleOrEngines =
      currentNodeMajor === '22'
        ? '>=24.0.0 <25.0.0 || >=26.0.0 <27.0.0'
        : '>=22.12.0 <23.0.0 || >=23.0.0 <24.0.0';
    await assertRejectsWithoutInstalledDeps(
      incompatibleOrEngines,
      /Node version mismatch/,
    );
  });

  it('exits 1 without node_modules when engines.node uses unsupported range tokens', async () => {
    await assertRejectsWithoutInstalledDeps(
      '22.12.0 - 24.0.0',
      /Cannot validate engines\.node range format without installed dependencies/,
    );
  });

  it('ignores packageManager corepack hash suffix on patch check', async () => {
    const repo = makeTempRepo({
      nvmrc: currentNode,
      packageManager: 'npm@12.0.1+sha512-deadbeef',
    });
    tempRepos.push(repo);

    const { stdout, stderr } = await runValidateEnv(repo, {
      npm_config_user_agent: 'npm/12.0.1',
    });

    assert.doesNotMatch(String(stderr), /npm patch differs/);
    assert.match(stdout, /satisfy repository requirements/);
  });
});
