function parseSemverTriple(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(String(version).trim());
  if (!match) {
    return null;
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareSemverTriples(a, b) {
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) {
      return a[i] < b[i] ? -1 : 1;
    }
  }
  return 0;
}

function satisfiesComparator(versionTriple, comparator) {
  const trimmed = comparator.trim();
  let op = '=';
  let versionPart = trimmed;
  if (trimmed.startsWith('>=')) {
    op = '>=';
    versionPart = trimmed.slice(2).trim();
  } else if (trimmed.startsWith('<=')) {
    op = '<=';
    versionPart = trimmed.slice(2).trim();
  } else if (trimmed.startsWith('>')) {
    op = '>';
    versionPart = trimmed.slice(1).trim();
  } else if (trimmed.startsWith('<')) {
    op = '<';
    versionPart = trimmed.slice(1).trim();
  } else if (trimmed.startsWith('=')) {
    versionPart = trimmed.slice(1).trim();
  }
  const target = parseSemverTriple(versionPart);
  if (!target) {
    return false;
  }
  const comparison = compareSemverTriples(versionTriple, target);
  switch (op) {
    case '>=':
      return comparison >= 0;
    case '<=':
      return comparison <= 0;
    case '>':
      return comparison > 0;
    case '<':
      return comparison < 0;
    default:
      return comparison === 0;
  }
}

/** Comparator-set ranges (for example `>=22.12.0 <25.0.0`) without the semver package. */
function satisfiesComparatorSet(versionTriple, range) {
  const parts = range.trim().split(/\s+/).filter(Boolean);
  const comparators = parts.filter((part) => /^[><=]/.test(part));
  const unsupported = parts.filter((part) => !/^[><=]/.test(part));
  if (unsupported.length > 0) {
    return null;
  }
  if (comparators.length === 0) {
    return satisfiesComparator(versionTriple, `=${parts[0] ?? ''}`);
  }
  return comparators.every((part) => satisfiesComparator(versionTriple, part));
}

/**
 * Comparator-set ranges, including `||` unions used by engines.node, without
 * the semver package.
 */
export function satisfiesEngineWithoutSemver(version, range) {
  const versionTriple = parseSemverTriple(version);
  if (!versionTriple) {
    return false;
  }
  const alternatives = range.split('||').map((part) => part.trim());
  if (alternatives.length === 0 || alternatives.some((part) => part.length === 0)) {
    return null;
  }
  let matched = false;
  for (const alternative of alternatives) {
    const result = satisfiesComparatorSet(versionTriple, alternative);
    if (result === null) {
      return null;
    }
    if (result) {
      matched = true;
    }
  }
  return matched;
}