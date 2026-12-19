import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { satisfiesEngineWithoutSemver } from './lib/engine-range-without-semver.mjs';

function satisfiesEngine(version, range, packageJsonPath) {
  try {
    const semver = createRequire(packageJsonPath)('semver');
    return semver.satisfies(version, range, { includePrerelease: false });
  } catch {
    if (/[\^~*x]/.test(range)) {
      console.error(
        'Cannot validate engines.node without installed dependencies; run npm ci first.'
      );
      process.exit(1);
    }
    const satisfied = satisfiesEngineWithoutSemver(version, range);
    if (satisfied === null) {
      console.error(
        'Cannot validate engines.node range format without installed dependencies; run npm ci first.'
      );
      process.exit(1);
    }
    return satisfied;
  }
}

function resolveNpmCliInvocation() {
  const npmExecPath = process.env.npm_execpath;
  if (npmExecPath) {
    return { command: process.execPath, args: [npmExecPath, '--version'] };
  }

  return {
    command: join(dirname(process.execPath), 'npm'),
    args: ['--version'],
  };
}

function detectNpmVersion() {
  const fromUserAgent = process.env.npm_config_user_agent?.match(
    /npm\/(\d+\.\d+\.\d+)/
  )?.[1];
  if (fromUserAgent) {
    return fromUserAgent;
  }

  const { command, args } = resolveNpmCliInvocation();
  try {
    return execFileSync(command, args, { encoding: 'utf8' }).trim();
  } catch {
    return undefined;
  }
}

const root = process.cwd();
const packageJsonPath = resolve(root, 'package.json');
const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
const pinnedNode = readFileSync(resolve(root, '.nvmrc'), 'utf8').trim();
const pinnedNpm = String(packageJson.packageManager ?? '')
  .replace(/^npm@/, '')
  .split('+')[0]
  .trim();
const engineRange = packageJson.engines?.node;

const currentNode = process.version.replace(/^v/, '');
const currentNpm = detectNpmVersion();

const pinnedNodeMajor = pinnedNode.split('.')[0];
const currentNodeMajor = currentNode.split('.')[0];
const pinnedNpmMajor = pinnedNpm.split('.')[0];
const currentNpmMajor = currentNpm?.split('.')[0];

if (!engineRange) {
  console.error('Missing package.json engines.node');
  process.exit(1);
}

if (!satisfiesEngine(currentNode, engineRange, packageJsonPath)) {
  console.error(
    `Node version mismatch: expected ${engineRange} (engines.node), got ${currentNode}`
  );
  process.exit(1);
}

if (currentNpmMajor !== pinnedNpmMajor) {
  console.error(
    `npm major mismatch: expected ${pinnedNpmMajor}.x from packageManager, got ${currentNpm ?? 'unknown'}`
  );
  process.exit(1);
}

if (currentNodeMajor !== pinnedNodeMajor) {
  console.warn(
    `Node major differs from recommended .nvmrc (${pinnedNode}); current ${currentNode}`
  );
} else if (currentNode !== pinnedNode) {
  console.warn(
    `Node patch differs from pinned .nvmrc: expected ${pinnedNode}, got ${currentNode}`
  );
}

if (currentNpm && currentNpm !== pinnedNpm) {
  console.warn(
    `npm patch differs from packageManager: expected ${pinnedNpm}, got ${currentNpm}`
  );
}

console.log(
  `Node ${currentNode} and npm ${currentNpm ?? 'unknown'} satisfy repository requirements.`
);
