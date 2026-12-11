#!/usr/bin/env node

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { parseFragment } from 'parse5';

const sourcePath = 'src/data/daily-driver-fixture.json';
const publicPath = 'public/examples/daily-driver-fixture.json';
const source = await readFile(sourcePath, 'utf8');
const published = await readFile(publicPath, 'utf8');
assert.equal(published, source, `${publicPath} is stale; copy the canonical fixture manifest from ${sourcePath}`);

const fixture = JSON.parse(source);
const coverageSourcePath = 'src/data/daily-driver-acceptance-coverage.json';
const coveragePublicPath = 'public/examples/daily-driver-acceptance-coverage.json';
const coverageSource = await readFile(coverageSourcePath, 'utf8');
const coveragePublished = await readFile(coveragePublicPath, 'utf8');
assert.equal(coveragePublished, coverageSource, `${coveragePublicPath} is stale; copy the canonical coverage from ${coverageSourcePath}`);
const coverage = JSON.parse(coverageSource);
const canonicalArtifactPath = 'src/data/greeting-structural.json';
const canonicalArtifact = await readFile(canonicalArtifactPath, 'utf8');
const releaseTruth = JSON.parse(await readFile('src/data/release-truth.json', 'utf8'));
const proofComponent = await readFile('src/components/DiffGraphProof.tsx', 'utf8');
const topologyNavigation = await readFile('src/lib/topology-navigation.ts', 'utf8');
assert.match(proofComponent, /role="group" aria-label="DiffGraph topology"/, 'interactive topology must expose a labeled control group');
assert.equal(
  (proofComponent.match(/aria-controls="selected-diffgraph-evidence"/g) ?? []).length,
  3,
  'each topology control must identify the evidence panel it updates',
);
assert.match(topologyNavigation, /topologySelections = \["file", "relationship", "symbol"\]/, 'topology controls must retain their documented navigation order');
assert.match(proofComponent, /onKeyDown=\{\(event\) => handleTopologyKeyDown\(event, "file"\)\}/, 'file topology control must support keyboard navigation');
assert.match(proofComponent, /onKeyDown=\{\(event\) => handleTopologyKeyDown\(event, "relationship"\)\}/, 'relationship topology control must support keyboard navigation');
assert.match(proofComponent, /onKeyDown=\{\(event\) => handleTopologyKeyDown\(event, "symbol"\)\}/, 'symbol topology control must support keyboard navigation');
assert.match(topologyNavigation, /event\.key === "ArrowDown" \|\| event\.key === "ArrowRight"/, 'topology controls must support forward arrow navigation');
assert.match(topologyNavigation, /event\.key === "ArrowUp" \|\| event\.key === "ArrowLeft"/, 'topology controls must support backward arrow navigation');
assert.match(topologyNavigation, /event\.key === "Home"/, 'topology controls must support Home navigation');
assert.match(topologyNavigation, /event\.key === "End"/, 'topology controls must support End navigation');
assert.match(proofComponent, /nextTopologySelection\(event, currentSelection\)/, 'topology controls must use the tested keyboard-navigation behavior');
execFileSync('bun', ['scripts/validate-topology-key-navigation.ts'], { stdio: 'inherit' });
assert.match(
  proofComponent,
  /<aside id="selected-diffgraph-evidence"[^>]*aria-live="polite"[^>]*aria-label="Selected DiffGraph evidence"/,
  'selected evidence must be a named polite live region',
);
assert.equal(fixture.schemaVersion, 1, 'unsupported fixture manifest schema');
assert.match(fixture.fixtureVersion, /^\d{4}-\d{2}-\d{2}\.\d+$/, 'fixtureVersion must be date-versioned');
assert.equal(fixture.source.repository, releaseTruth.cli.repository, 'fixture source must be the pinned CLI repository');
assert.match(fixture.source.commit, /^[0-9a-f]{40}$/, 'fixture source must pin an exact commit');
assert.equal(fixture.source.commit, releaseTruth.cli.sourceRevision, 'fixture source must use the pinned CLI revision');
assert.equal(fixture.source.commitUrl, `${fixture.source.repository}/commit/${fixture.source.commit}`, 'fixture commit URL must match pinned source');
assert.match(proofComponent, /const schemaUrl = `https:\/\/github\.com\/WildestAI\/wild\/blob\/\$\{fixture\.source\.commit\}\/diffgraph\/schema\/diffgraph-v2\.schema\.json`;/, 'proof schema link must use the fixture-pinned CLI source revision');
assert.match(proofComponent, /<a href=\{schemaUrl\}[^>]*>View schema\b/, 'proof schema link must use the pinned schema URL');
assert(!proofComponent.includes('/wild/blob/main/'), 'proof must not link its release schema evidence to an unpinned main branch');
assert.match(proofComponent, /import artifact from "@\/data\/greeting-structural\.json";/, 'proof must bundle the canonical artifact instead of loading it at runtime');
assert.match(proofComponent, /import fixture from "@\/data\/daily-driver-fixture\.json";/, 'proof must bundle the fixture manifest instead of loading it at runtime');
assert.match(proofComponent, /import coverage from "@\/data\/daily-driver-acceptance-coverage\.json";/, 'proof must bundle the acceptance coverage instead of loading it at runtime');
assert.match(proofComponent, /Daily-driver evidence status/, 'proof must render an honest static evidence status summary');
assert.match(proofComponent, /\{coverage\.criteria\.map\(\(criterion\) => \(\s*<li key=\{criterion\.id\}/, 'proof must render acceptance criteria as rows');
assert.match(proofComponent, /<span className="block text-xs">\{criterion\.note\}<\/span>/, 'proof must render each criterion note');
assert(!/\b(?:fetch|XMLHttpRequest|axios)\b/.test(proofComponent), 'proof must keep its rendered topology usable without runtime network requests');
assert.match(proofComponent, /const fixtureManifestUrl = "\/examples\/daily-driver-fixture\.json";/, 'proof fixture link must remain a checked-in public asset');
assert.match(proofComponent, /const reviewerTaskProtocolUrl = "\/examples\/daily-driver-review-task\.json";/, 'proof reviewer protocol link must remain a checked-in public asset');
assert.match(proofComponent, /const acceptanceCoverageUrl = "\/examples\/daily-driver-acceptance-coverage\.json";/, 'proof coverage link must remain a checked-in public asset');
assert.match(fixture.source.range, /clean, temporary Git repository.*sanitized/i, 'fixture must describe its sanitized reproduction range');
assert.match(fixture.source.license, /MIT/i, 'fixture must disclose its source license');
assert.equal(fixture.artifact.schemaVersion, releaseTruth.cli.artifactSchemaVersion, 'fixture must pin the artifact schema declared by the pinned CLI source revision');
assert.equal(fixture.artifact.mode, 'AI-off structural JSON', 'fixture must be explicit about AI-off mode');
assert.match(fixture.artifact.generator, /^wild \d+\.\d+\.\d+$/, 'fixture must pin an exact CLI version');
assert.equal(fixture.repeat.command, 'node scripts/validate-acceptance-fixture.mjs', 'fixture repeat command must be deterministic');
assert.match(fixture.repeat.expected, /without network access/i, 'fixture validation must be offline');
assert.equal(fixture.limitations.length, 3, 'fixture limitations must remain explicit');
assert.equal(coverage.schemaVersion, 1, 'unsupported acceptance coverage schema');
assert.equal(coverage.fixtureVersion, fixture.fixtureVersion, 'acceptance coverage must be versioned with its fixture');
assert.equal(coverage.status, 'partial-evidence', 'coverage must not overstate the incomplete daily-driver evidence');
assert.match(coverage.purpose, /unmeasured/i, 'coverage must describe its honest evidence boundary');
const expectedCoverage = new Map([
  ['sanitized-fixture-and-artifact', 'baseline-evidence'],
  ['clean-install-and-first-graph', 'not-measured'],
  ['standalone-html-and-conventional-diff-proof', 'baseline-evidence'],
  ['ai-off-and-provider-paths', 'not-measured'],
  ['recovery-paths', 'not-measured'],
  ['cross-file-context-and-conservative-cases', 'not-measured'],
  ['performance-and-cache-measurements', 'not-measured'],
  ['released-cli-extension-json-compatibility', 'not-measured'],
  ['reviewer-task-outcome', 'protocol-only'],
  ['website-claim-and-static-fallback', 'baseline-evidence'],
  ['non-secret-release-gate', 'baseline-evidence'],
]);
assert.equal(coverage.criteria.length, expectedCoverage.size, 'coverage must account for every daily-driver acceptance criterion');
for (const entry of coverage.criteria) {
  assert.equal(entry.status, expectedCoverage.get(entry.id), `unexpected coverage status for ${entry.id}`);
  assert.equal(typeof entry.note, 'string', `${entry.id} must explain its evidence boundary`);
  assert(Array.isArray(entry.evidence), `${entry.id} evidence must be an array`);
  for (const evidence of entry.evidence) {
    assert.match(
      evidence,
      /^(?:\/|https:\/\/github\.com\/WildestAI\/wildest-ai-website\/blob\/main\/)/,
      `${entry.id} evidence must use a public path or repository source URL`,
    );
  }
}
assert.equal(new Set(coverage.criteria.map((entry) => entry.id)).size, expectedCoverage.size, 'coverage criterion IDs must be unique');
assert(coverage.criteria.find((entry) => entry.id === 'sanitized-fixture-and-artifact').evidence.includes('/examples/daily-driver-fixture.json'), 'fixture coverage must link the fixture manifest');
assert(coverage.criteria.find((entry) => entry.id === 'reviewer-task-outcome').evidence.includes('/examples/daily-driver-review-task.json'), 'reviewer coverage must link the protocol');
assert.match(
  coverage.criteria.find((entry) => entry.id === 'standalone-html-and-conventional-diff-proof').note,
  /standalone HTML report.*canonical structural JSON.*conventional textual diff/i,
  'coverage must distinguish checked-in standalone proof from an unmeasured conventional diff/PR comparison',
);
assert.match(
  coverage.criteria.find((entry) => entry.id === 'cross-file-context-and-conservative-cases').note,
  /cross-file.*inheritance.*unresolved\/external/i,
  'coverage must explicitly retain the unmeasured cross-file and conservative-context boundary',
);

for (const [name, entry] of Object.entries(fixture.artifact.files)) {
  assert.match(entry.path, /^public\/examples\//, `${name} must be a checked-in public example`);
  assert.match(entry.sha256, /^[0-9a-f]{64}$/, `${name} must pin a SHA-256 digest`);
  const bytes = await readFile(entry.path);
  const actual = createHash('sha256').update(bytes).digest('hex');
  assert.equal(actual, entry.sha256, `${name} checksum does not match fixture manifest`);
}

const beforeBlob = await readFile(fixture.artifact.files.beforeBlob.path, 'utf8');
const afterBlob = await readFile(fixture.artifact.files.afterBlob.path, 'utf8');
assert.equal(fixture.artifact.files.beforeBlob.path, 'public/examples/greeting.before.py', 'fixture must publish a Git pre-image');
assert.equal(fixture.artifact.files.afterBlob.path, 'public/examples/greeting.after.py', 'fixture must publish a Git post-image');
const beforeBlobUrl = `/${fixture.artifact.files.beforeBlob.path.replace(/^public\//, '')}`;
const afterBlobUrl = `/${fixture.artifact.files.afterBlob.path.replace(/^public\//, '')}`;
assert(proofComponent.includes(`const sampleBeforeBlobUrl = "${beforeBlobUrl}";`), 'proof pre-image URL must match the manifest path');
assert(proofComponent.includes(`const sampleAfterBlobUrl = "${afterBlobUrl}";`), 'proof post-image URL must match the manifest path');
assert.match(proofComponent, /<a href=\{sampleBeforeBlobUrl\}[^>]*>[\s\S]*?View Git pre-image<\/a>/, 'proof pre-image anchor must reference the published Git pre-image');
assert.match(proofComponent, /<a href=\{sampleAfterBlobUrl\}[^>]*>[\s\S]*?View Git post-image<\/a>/, 'proof post-image anchor must reference the published Git post-image');
const publishedArtifact = await readFile(fixture.artifact.files.artifact.path, 'utf8');
assert.equal(
  publishedArtifact,
  canonicalArtifact,
  `${fixture.artifact.files.artifact.path} is stale; copy the canonical artifact from ${canonicalArtifactPath}`,
);
assert.match(
  proofComponent,
  /const sampleArtifactUrl = "\/examples\/greeting-structural\.json";/,
  'proof must link its rendered canonical artifact to the published fixture artifact',
);
assert.match(
  proofComponent,
  /const sampleDiffUrl = "\/examples\/greeting\.diff";/,
  'proof must link its evidence view to the published fixture diff',
);
assert.match(
  proofComponent,
  /const sampleStandaloneHtmlUrl = "\/examples\/greeting-structural\.html"/,
  'proof must link the checked-in standalone report',
);
assert.match(
  proofComponent,
  /<a href=\{sampleStandaloneHtmlUrl\}[^>]*>[\s\S]*?Open standalone graph<\/a>/,
  'proof standalone-report anchor must reference the public URL constant',
);
const standaloneHtml = await readFile(fixture.artifact.files.standaloneHtml.path, 'utf8');
assert.match(standaloneHtml, /Offline standalone rendering/, 'standalone report must disclose its offline fixture boundary');
const standaloneReportUrl = new URL(
  `/${fixture.artifact.files.standaloneHtml.path.replace(/^public\//, '')}`,
  'https://fixture.invalid',
);
function walkHtmlElements(html, visitor, { includeDeclarativeShadowContent = false } = {}) {
  const walk = (node) => {
    if (node.tagName) visitor(node);
    for (const child of node.childNodes ?? []) walk(child);
    if (includeDeclarativeShadowContent && attributeValue(node, 'shadowrootmode') !== undefined) {
      for (const child of node.content?.childNodes ?? []) walk(child);
    }
  };
  walk(parseFragment(html));
}

function attributeValue(node, qualifiedName) {
  const [prefix, name] = qualifiedName.includes(':')
    ? qualifiedName.split(':', 2)
    : [undefined, qualifiedName];
  return node.attrs?.find((attribute) => (
    attribute.name === name && (prefix === undefined ? attribute.prefix === undefined : attribute.prefix === prefix)
  ))?.value;
}

function normalizeUrlValue(value) {
  return value
    .replace(/^[\0-\x20]+|[\0-\x20]+$/g, '')
    .replace(/[\t\n\f\r ]/g, '');
}

function srcsetUrls(value) {
  const urls = [];
  let index = 0;
  while (index < value.length) {
    while (/[\t\n\f\r ,]/.test(value[index] ?? '')) index += 1;
    if (index >= value.length) break;

    const start = index;
    const isDataUrl = value.slice(index, index + 5).toLowerCase() === 'data:';
    while (index < value.length && (isDataUrl || value[index] !== ',') && !/[\t\n\f\r ]/.test(value[index])) index += 1;
    const url = value.slice(start, index);
    const trailingComma = isDataUrl && /,+$/.test(url);
    urls.push(trailingComma ? url.replace(/,+$/, '') : url);

    // A data URL legitimately contains commas. A trailing comma, however,
    // terminates that candidate; resume with the candidate after it.
    if (trailingComma) continue;

    // Its descriptor (if any) ends at the next comma, which begins the
    // following srcset candidate.
    while (index < value.length && value[index] !== ',') index += 1;
    if (value[index] === ',') index += 1;
  }
  return urls;
}

function decodeCssCodePoint(hex) {
  const codePoint = Number.parseInt(hex, 16);
  return String.fromCodePoint(
    codePoint === 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)
      ? 0xfffd
      : codePoint,
  );
}

function decodeCssEscapes(value) {
  return value.replace(/\\(?:\r\n|[\n\r\f])|\\([0-9a-f]{1,6})(?:[\t\n\f\r ]+)?|\\(.)/gi, (match, hex, escaped) => {
    if (/^\\(?:\r\n|[\n\r\f])$/.test(match)) return '';
    return hex === undefined ? escaped : decodeCssCodePoint(hex);
  });
}

function cssWithoutComments(value) {
  let result = '';
  let quote;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (quote) {
      result += character;
      if (character === '\\') result += value[++index] ?? '';
      else if (character === quote || character === '\n' || character === '\r' || character === '\f') quote = undefined;
      continue;
    }
    if (character === '\\') {
      result += character + (value[++index] ?? '');
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      result += character;
    } else if (value.slice(index, index + 4).toLowerCase() === 'url('
      && !isCssIdentifierCharacter(value[index - 1])
      && !/^[\t\n\f\r ]*['"]/.test(value.slice(index + 4))) {
      // `/*` is URL data inside an unquoted url() token, not a comment opener.
      // Keep the token intact so the resource scanner can inspect every layer.
      let cursor = index;
      for (; cursor < value.length; cursor += 1) {
        result += value[cursor];
        if (value[cursor] === '\\') result += value[++cursor] ?? '';
        else if (value[cursor] === ')') break;
      }
      index = cursor;
    } else if (character === '/' && value[index + 1] === '*') {
      const end = value.indexOf('*/', index + 2);
      result += ' '.repeat((end < 0 ? value.length : end + 2) - index);
      index = end < 0 ? value.length : end + 1;
    } else result += character;
  }
  return result;
}

function isCssIdentifierCharacter(character) {
  return /[a-z0-9_-]/i.test(character) || (character?.codePointAt(0) ?? 0) >= 0x80;
}

function cssIdentifierAt(value, start) {
  let decoded = '';
  let index = start;
  while (index < value.length) {
    const character = value[index];
    if (isCssIdentifierCharacter(character)) {
      decoded += character;
      index += 1;
      continue;
    }
    if (character !== '\\' || index + 1 >= value.length) break;
    const escape = value.slice(index).match(/^\\([0-9a-f]{1,6})(?:\r\n|[\t\n\f\r ])?|^\\(.)/i);
    if (!escape) break;
    if (escape[1] === undefined) {
      decoded += escape[2];
    } else {
      decoded += decodeCssCodePoint(escape[1]);
    }
    index += escape[0].length;
  }
  return { decoded, end: index };
}

function cssFunctions(value, name) {
  const functions = [];
  const expression = name.toLowerCase();
  let quote;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (quote) {
      if (character === '\\') index += 1;
      else if (character === quote || character === '\n' || character === '\r' || character === '\f') quote = undefined;
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      continue;
    }
    if (/[\t\n\f\r ]/.test(character)) {
      let cursor = index + 1;
      while (/[\t\n\f\r ]/.test(value[cursor] ?? '')) cursor += 1;
      index = cursor - 1;
      continue;
    }
    const identifier = cssIdentifierAt(value, index);
    const cursorAfterIdentifier = identifier.end;
    let cursor = cursorAfterIdentifier;
    while (/[\t\n\f\r ]/.test(value[cursor] ?? '')) cursor += 1;
    if (identifier.decoded.toLowerCase() !== expression
      || isCssIdentifierCharacter(value[index - 1])
      || isCssIdentifierCharacter(value[cursorAfterIdentifier])) {
      // Keep scanning non-matching function arguments for nested resource functions.
      if (value[cursor] !== '(' && cursorAfterIdentifier > index) index = cursorAfterIdentifier - 1;
      continue;
    }
    while (/[\t\n\f\r ]/.test(value[cursor] ?? '')) cursor += 1;
    if (value[cursor] !== '(') continue;
    const start = ++cursor;
    let depth = 1;
    let nestedQuote;
    for (; cursor < value.length; cursor += 1) {
      const nested = value[cursor];
      if (nestedQuote) {
        if (nested === '\\') cursor += 1;
        else if (nested === nestedQuote || nested === '\n' || nested === '\r' || nested === '\f') nestedQuote = undefined;
      } else if (nested === '\\') cursor += 1;
      else if (nested === '"' || nested === "'") nestedQuote = nested;
      else if (nested === '(' && expression === 'url') {
        // An unescaped parenthesis makes an unquoted URL a bad-url token.
        // Recover at its next unescaped closing parenthesis so later CSS
        // declarations remain visible to the outer scanner.
        for (cursor += 1; cursor < value.length; cursor += 1) {
          if (value[cursor] === '\\') cursor += 1;
          else if (value[cursor] === ')') break;
        }
        break;
      } else if (nested === '(') depth += 1;
      else if (nested === ')' && --depth === 0) break;
    }
    functions.push(value.slice(start, cursor));
    index = cursor;
  }
  return functions;
}

function cssString(value) {
  const quote = value[0];
  if (quote !== '"' && quote !== "'") return undefined;
  let result = '';
  for (let index = 1; index < value.length; index += 1) {
    const character = value[index];
    if (character === quote) return result;
    if (character === '\\') {
      result += character + (value[++index] ?? '');
    } else if (character === '\n' || character === '\r' || character === '\f') return undefined;
    else result += character;
  }
  return undefined;
}

function cssResourceUrls(value) {
  // CSS input preprocessing turns CRLF into a single LF before tokenization.
  // Do this before quote/escape scanning so a backslash-continuation consumes
  // the normalized newline rather than leaving its LF half behind.
  const css = cssWithoutComments(value.replace(/\r\n/g, '\n'));
  const urls = [];
  const addUrl = (url) => {
    if (url !== undefined) urls.push(decodeCssEscapes(url));
  };
  for (const argument of cssFunctions(css, 'url')) {
    const trimmed = argument.replace(/^[\t\n\f\r ]+/, '');
    addUrl(cssString(trimmed) ?? trimmed.match(/^([^\t\n\f\r )]+)/)?.[1]);
  }
  let importQuote;
  for (let index = 0; index < css.length; index += 1) {
    const character = css[index];
    if (importQuote) {
      if (character === '\\') index += 1;
      else if (character === importQuote || character === '\n' || character === '\r' || character === '\f') importQuote = undefined;
      continue;
    }
    if (character === '\\') {
      index += 1;
      continue;
    }
    if (character === '"' || character === "'") {
      importQuote = character;
      continue;
    }
    if (character !== '@') continue;
    const identifier = cssIdentifierAt(css, index + 1);
    if (identifier.decoded.toLowerCase() !== 'import') continue;
    let cursor = identifier.end;
    while (/[\t\n\f\r ]/.test(css[cursor] ?? '')) cursor += 1;
    addUrl(cssString(css.slice(cursor)));
  }
  for (const imageSetName of ['image-set', '-webkit-image-set']) {
    for (const argument of cssFunctions(css, imageSetName)) {
    let depth = 0;
    let quote;
    let candidateStart = 0;
    const candidates = [];
    for (let index = 0; index <= argument.length; index += 1) {
      const character = argument[index];
      if (quote) {
        if (character === '\\') index += 1;
        else if (character === quote || character === '\n' || character === '\r' || character === '\f') quote = undefined;
      } else if (character === '\\') index += 1;
      else if (character === '"' || character === "'") quote = character;
      else if (character === '(') depth += 1;
      else if (character === ')') depth -= 1;
      else if ((character === ',' && depth === 0) || character === undefined) {
        candidates.push(argument.slice(candidateStart, index).replace(/^[\t\n\f\r ]+/, ''));
        candidateStart = index + 1;
      }
    }
      for (const candidate of candidates) {
        if (/^url\s*\(/i.test(candidate)) continue;
        addUrl(cssString(candidate));
      }
    }
  }
  return urls;
}

function extractAnchorHrefs(html) {
  const hrefs = [];
  walkHtmlElements(html, (node) => {
    if (node.tagName !== 'a') return;
    const href = attributeValue(node, 'href');
    if (href !== undefined) hrefs.push(href);
  });
  return hrefs;
}

function assertOfflineStandaloneReport(html) {
  const automaticResourceAttributes = new Map([
    ['script', ['src']],
    ['link', ['href']],
    ['img', ['src', 'srcset']],
    ['iframe', ['src']],
    ['audio', ['src']],
    ['video', ['src', 'poster']],
    ['source', ['src', 'srcset']],
    ['track', ['src']],
    ['embed', ['src']],
    ['object', ['data']],
    ['image', ['href', 'xlink:href']],
    ['use', ['href', 'xlink:href']],
    ['feImage', ['href', 'xlink:href']],
  ]);
  const documentSourceAttributes = new Map([
    ['iframe', 'src'],
    ['embed', 'src'],
    ['object', 'data'],
  ]);
  // Browsers normalize backslashes in special-scheme URLs, so mixed slash forms
  // at the start of a resource reference can also introduce a remote authority.
  const networkReference = /^(?:(?:https?:)?[\\/]{2}|https?:)/i;
  const hasNetworkReference = (value) => networkReference.test(normalizeUrlValue(value));
  const cssHasNetworkReference = (value) => cssResourceUrls(value).some(hasNetworkReference);

  walkHtmlElements(html, (node) => {
    assert.notEqual(node.tagName, 'base', 'standalone report must not define a base URL');
    if (node.tagName === 'meta' && attributeValue(node, 'http-equiv')?.toLowerCase() === 'refresh') {
      assert.fail('standalone report must not use a refresh redirect');
    }
    if (node.tagName === 'iframe' && attributeValue(node, 'srcdoc') !== undefined) {
      assert.fail('standalone report must not define an iframe srcdoc document');
    }
    const documentSourceAttribute = documentSourceAttributes.get(node.tagName);
    if (documentSourceAttribute && /^data:/i.test(normalizeUrlValue(attributeValue(node, documentSourceAttribute) ?? ''))) {
      assert.fail(`standalone report must not define a data document: <${node.tagName} ${documentSourceAttribute}>`);
    }
    const resourceAttributes = [
      ...(automaticResourceAttributes.get(node.tagName) ?? []),
      ...(node.tagName === 'input' && attributeValue(node, 'type')?.toLowerCase() === 'image' ? ['src'] : []),
      ...(node.tagName === 'script' && node.namespaceURI === 'http://www.w3.org/2000/svg' ? ['href', 'xlink:href'] : []),
    ];
    for (const attribute of resourceAttributes) {
      const value = attributeValue(node, attribute);
      if (value === undefined) continue;
      const urls = attribute === 'srcset' ? srcsetUrls(value) : [value];
      assert(!urls.some(hasNetworkReference), `standalone report must not load a network resource: <${node.tagName} ${attribute}=${value}>`);
    }
    const css = node.tagName === 'style'
      ? node.childNodes?.map((child) => child.value ?? '').join('') ?? ''
      : attributeValue(node, 'style');
    if (css !== undefined) {
      assert(!cssHasNetworkReference(css), 'standalone report styles must not load a network resource');
    }
  }, { includeDeclarativeShadowContent: true });
}

assert.deepEqual(
  extractAnchorHrefs("<!-- <a href='comment.json'>comment</a --><textarea><a href='textarea.json'>not a link</a></textarea><a data-note=' href=\"ignored.json\"' href='kept.json'>fixture</a><span href=\"not-an-anchor.json\">ignore</span>"),
  ['kept.json'],
  'standalone link validation must parse href attributes from real HTML anchors only',
);

assertOfflineStandaloneReport(standaloneHtml);
assert.throws(
  () => assertOfflineStandaloneReport('<img src="https://example.invalid/tracker.png">'),
  /must not load a network resource/,
  'offline gate must reject remote automatic resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img src="https:example.invalid/tracker.png">'),
  /must not load a network resource/,
  'offline gate must reject remote automatic resources without slash-prefixed schemes',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<img srcset="data:text/plain,https://evidence.invalid 1x">'),
  'offline gate must not mistake text inside an inline data URL for another srcset candidate',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img srcset="data:image/svg+xml,%3Csvg%3E, https://example.invalid/tracker.png 2x">'),
  /must not load a network resource/,
  'offline gate must inspect candidates after a trailing inline data URL comma',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img srcset="data:image/svg+xml,%3Csvg%3E 1x, https://example.invalid/tracker.png 2x">'),
  /must not load a network resource/,
  'offline gate must inspect candidates after an inline data URL descriptor',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img src="\\\\example.invalid/tracker.png">'),
  /must not load a network resource/,
  'offline gate must reject backslash authority automatic resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img src="/\\example.invalid/tracker.png">'),
  /must not load a network resource/,
  'offline gate must reject mixed-separator authority automatic resources',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<img src="images/local.png">'),
  'offline gate must allow local automatic resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<meta http-equiv="refresh" content="0;url=https://example.invalid">'),
  /must not use a refresh redirect/,
  'offline gate must reject refresh redirects',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img src=" \nhttps://example.invalid/tracker.png">'),
  /must not load a network resource/,
  'offline gate must normalize browser URL whitespace',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img src="&#1;https://example.invalid/tracker.png">'),
  /must not load a network resource/,
  'offline gate must normalize leading C0 controls before resolving resource URLs',
);
assert.throws(
  () => assertOfflineStandaloneReport('<img srcset="local.png 1x, https://example.invalid/tracker.png 2x">'),
  /must not load a network resource/,
  'offline gate must inspect every srcset candidate',
);
assert.throws(
  () => assertOfflineStandaloneReport('<input type="image" src="https://example.invalid/button.png">'),
  /must not load a network resource/,
  'offline gate must reject remote image input resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<template shadowrootmode="open"><img src="https://example.invalid/tracker.png"></template>'),
  /must not load a network resource/,
  'offline gate must inspect declarative shadow content',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image: url(https://example.invalid/tracker.png)"></div>'),
  /styles must not load a network resource/,
  'offline gate must reject remote style attribute resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image: url(https:example.invalid/tracker.png)"></div>'),
  /styles must not load a network resource/,
  'offline gate must reject slashless remote style attribute resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image: url(//example.invalid/tracker.png)"></div>'),
  /styles must not load a network resource/,
  'offline gate must reject protocol-relative style attribute resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<style>.report { background-image: url(//example.invalid/tracker.png); }</style>'),
  /styles must not load a network resource/,
  'offline gate must reject protocol-relative style block resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<svg><image href="https://example.invalid/tracker.png" /></svg>'),
  /must not load a network resource/,
  'offline gate must reject remote SVG image resources',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<svg><image href="images/tracker.png" /></svg>'),
  'offline gate must allow local SVG image resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<svg><filter><feImage href="https://example.invalid/tracker.png" /></filter></svg>'),
  /must not load a network resource/,
  'offline gate must reject remote SVG filter image resources',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<svg><filter><feImage xlink:href="images/tracker.png" /></filter></svg>'),
  'offline gate must allow local SVG filter image resources',
);
assert.throws(
  () => assertOfflineStandaloneReport('<svg><use href="https://example.invalid/icons.svg#icon" /></svg>'),
  /must not load a network resource/,
  'offline gate must reject remote external SVG use documents',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<svg><use xlink:href="#icon" /></svg>'),
  'offline gate must allow same-document SVG use references',
);
for (const svgScript of [
  '<svg><script href="https://example.invalid/script.js"></script></svg>',
  '<svg><script xlink:href="https://example.invalid/script.js"></script></svg>',
]) {
  assert.throws(
    () => assertOfflineStandaloneReport(svgScript),
    /must not load a network resource/,
    'offline gate must reject remote SVG script resources',
  );
}
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<svg><script>/* inline */</script></svg>'),
  'offline gate must allow inline SVG scripts',
);
for (const svgImage of [
  '<svg><image xlink:href="images/local.png" href="https://example.invalid/tracker.png" /></svg>',
  '<svg><image href="https://example.invalid/tracker.png" xlink:href="images/local.png" /></svg>',
]) {
  assert.throws(
    () => assertOfflineStandaloneReport(svgImage),
    /must not load a network resource/,
    'offline gate must reject a remote unprefixed SVG href regardless of xlink attribute order',
  );
}
assert.throws(
  () => assertOfflineStandaloneReport('<iframe srcdoc="<img src=\'https://example.invalid/tracker.png\'>"></iframe>'),
  /must not define an iframe srcdoc document/,
  'offline gate must reject embedded iframe documents',
);
for (const embeddedDocument of [
  '<iframe src="data:text/html,%3Cimg%20src%3D%22https%3A%2F%2Fexample.invalid%2Ftracker.png%22%3E"></iframe>',
  '<embed src="data:text/html,%3Cimg%20src%3D%22https%3A%2F%2Fexample.invalid%2Ftracker.png%22%3E">',
  '<object data="data:text/html,%3Cimg%20src%3D%22https%3A%2F%2Fexample.invalid%2Ftracker.png%22%3E"></object>',
]) {
  assert.throws(
    () => assertOfflineStandaloneReport(embeddedDocument),
    /must not define a data document/,
    'offline gate must reject data documents that could load remote resources',
  );
}
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<img src="data:image/png;base64,AAAA">'),
  'offline gate must allow ordinary inline image data',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image: url(https:\\2f\\2f example.invalid/tracker.png)"></div>'),
  /styles must not load a network resource/,
  'offline gate must reject CSS-escaped remote style URLs',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background:\\/*;background-image:url(https://example.invalid/x.png);*/">visible</div>'),
  /styles must not load a network resource/,
  'offline gate must not treat an escaped slash as a CSS comment opener',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image:url(images/*),url(https://example.invalid/tracker.png)"></div>'),
  /styles must not load a network resource/,
  'offline gate must preserve comment-like text inside unquoted CSS URLs',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<div style='background-image:url("images/local.png" /* " */);background-image:url(https://example.invalid/tracker.png)'></div>`),
  /styles must not load a network resource/,
  'offline gate must discard comments after quoted CSS URLs',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<div style="background-image: url(images/tracker.png)"></div>'),
  'offline gate must allow local style URLs',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<div style="background-image: url( https://example.invalid/local.png)"></div>'),
  'offline gate must preserve non-CSS whitespace in relative CSS URLs',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image: u\\72l(https://example.invalid/tracker.png)"></div>'),
  /styles must not load a network resource/,
  'offline gate must decode escaped CSS function names',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<div style="background-image: u\\72l(images/tracker.png)"></div>'),
  'offline gate must allow local resources from escaped CSS function names',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>.report { background-image: éurl(https://example.invalid/tracker.png); }</style>'),
  'offline gate must not treat a longer CSS function identifier as url()',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>.\\110000 { color: red; }</style>'),
  'offline gate must safely normalize out-of-range CSS escapes in selectors',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>.report { background-image: url("images/\\110000.png"); }</style>'),
  'offline gate must safely normalize out-of-range CSS escapes in resource URLs',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<style>.${'é'.repeat(50_000)} { background-image: url(https://example.invalid/tracker.png); }</style>`),
  /styles must not load a network resource/,
  'offline gate must scan past long non-function identifiers without hiding later remote resources',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(`<style>/* ${'x'.repeat(50_000)} */</style>`),
  'offline gate must scan long resource-free comments without quadratic whitespace rescans',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(`<style>.report { content: "${'@'.repeat(200_000)}"; }</style>`),
  'offline gate must scan a long quoted at-sign sequence linearly',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<style>
div { content:"\n; background-image:url(https://example.invalid/tracker.png) }
</style><div>visible</div>`),
  /styles must not load a network resource/,
  'offline gate must recover from an unescaped newline in a CSS string',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style=\'content:"x\\&#13;&#10;"; background-image:url(https://example.invalid/tracker.png)\'></div>'),
  /styles must not load a network resource/,
  'offline gate must preserve an escaped CRLF continuation in CSS strings',
);
assert.throws(
  () => assertOfflineStandaloneReport(String.raw`<div style='background-image:url("ht\
tps://example.invalid/tracker.png")'></div>`),
  /styles must not load a network resource/,
  'offline gate must decode an escaped newline in a remote CSS URL',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(String.raw`<div style='background-image:url("images/\
tracker.png")'></div>`),
  'offline gate must allow a local CSS URL with an escaped newline',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<div style="background-image: image-set('https://example.invalid/tracker.png' 1x)"></div>`),
  /styles must not load a network resource/,
  'offline gate must reject remote image-set string candidates',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(`<div style="background-image: image-set('images/tracker.png' 1x)"></div>`),
  'offline gate must allow local image-set string candidates',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: image-set("images/local.png" 1x, "https://example.invalid/tracker.png" 2x); }</style><div class="report"></div>`),
  /styles must not load a network resource/,
  'offline gate must inspect every image-set string candidate',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: image-set(url("images/local.png") 1x, "https://example.invalid/tracker.png" 2x); }</style><div class="report"></div>`),
  /styles must not load a network resource/,
  'offline gate must inspect image-set candidates after nested functions',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: image-set(url(images/local\\(.png) 1x, "https://example.invalid/tracker.png" 2x); }</style><div class="report"></div>`),
  /styles must not load a network resource/,
  'offline gate must inspect image-set candidates after escaped parentheses in nested URLs',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: image-set("images/local.png" type("image/png") 1x, "https://example.invalid/tracker.png" 2x); }</style><div class="report"></div>`),
  /styles must not load a network resource/,
  'offline gate must ignore type strings while inspecting every image-set candidate',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: image-set("images/local.png" 1x, "images/retina.png" 2x); }</style><div class="report"></div>`),
  'offline gate must allow an all-local image-set candidate list',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: image-set(url("images/local.png") 1x, "images/retina.png" type("image/png") 2x); }</style><div class="report"></div>`),
  'offline gate must allow local image-set candidates with nested functions',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: image-set(url(images/local\\(.png) 1x, "images/retina.png" 2x); }</style><div class="report"></div>`),
  'offline gate must allow image-set candidates after escaped parentheses in nested local URLs',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: -webkit-image-set("https://example.invalid/tracker.png" 1x); }</style><div class="report"></div>`),
  /styles must not load a network resource/,
  'offline gate must reject remote -webkit-image-set candidates',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport(`<style>.report { background-image: -webkit-image-set("images/tracker.png" 1x, "images/retina.png" 2x); }</style><div class="report"></div>`),
  'offline gate must allow all-local -webkit-image-set candidates',
);
assert.throws(
  () => assertOfflineStandaloneReport(`<div style='font-family:"\\22";background-image:url(https://example.invalid/tracker.png)'>visible</div>`),
  /styles must not load a network resource/,
  'offline gate must preserve CSS string boundaries before decoding escapes',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image: url(https://example.invalid/tracker.png"></div>'),
  /styles must not load a network resource/,
  'offline gate must reject EOF-terminated remote style URLs',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<div style="background-image: url(images/tracker.png"></div>'),
  'offline gate must allow EOF-terminated local style URLs',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<div style="background-image: url(images//local.png)"></div>'),
  'offline gate must allow relative style URLs with double slashes in their path',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background-image: url(images/local\\(.png), url(https://example.invalid/tracker.png)"></div>'),
  /network resource/,
  'offline gate must continue after escaped parentheses in an unquoted local CSS URL',
);
assert.throws(
  () => assertOfflineStandaloneReport('<div style="background:url(local(.png);background-image:url(https://example.invalid/tracker.png)"></div>'),
  /network resource/,
  'offline gate must recover from a bad unquoted URL before scanning later declarations',
);
for (const css of [
  '@import"https://example.invalid/tracker.css";',
  '@import/* deliberately no whitespace */"https://example.invalid/tracker.css";',
]) {
  assert.throws(
    () => assertOfflineStandaloneReport(`<style>${css}</style>`),
    /styles must not load a network resource/,
    'offline gate must reject remote CSS imports without whitespace',
  );
}
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>@import/* local resource */"styles/local.css";</style>'),
  'offline gate must allow local CSS imports with comments',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>/* @import"https://example.invalid/unused.css"; */</style>'),
  'offline gate must ignore commented CSS imports',
);
assert.throws(
  () => assertOfflineStandaloneReport('<style>@\\69mport"https://example.invalid/tracker.css";</style>'),
  /styles must not load a network resource/,
  'offline gate must decode escaped CSS import identifiers',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>@\\69mport"styles/local.css";</style>'),
  'offline gate must allow local escaped CSS imports',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>@\\69  mport"https://example.invalid/tracker.css";</style>'),
  'offline gate must preserve a second whitespace character after a hexadecimal CSS escape',
);
assert.throws(
  () => assertOfflineStandaloneReport('<style>@import url(local\\".css); @import "https://example.invalid/tracker.css";</style>'),
  /styles must not load a network resource/,
  'offline gate must scan imports after escaped quotes in unquoted URLs',
);
assert.doesNotThrow(
  () => assertOfflineStandaloneReport('<style>@import url(local\\".css); @import "styles/local.css";</style>'),
  'offline gate must allow local imports after escaped quotes in unquoted URLs',
);

const standaloneHrefUrls = extractAnchorHrefs(standaloneHtml)
  .map((href) => new URL(href, standaloneReportUrl).href);
for (const [name, entry] of Object.entries({
  artifact: fixture.artifact.files.artifact,
  diff: fixture.artifact.files.diff,
})) {
  const expectedUrl = new URL(`/${entry.path.replace(/^public\//, '')}`, standaloneReportUrl).href;
  assert(
    standaloneHrefUrls.includes(expectedUrl),
    `standalone report must link the canonical ${name} at ${expectedUrl}`,
  );
}

assert.equal(
  `public${proofComponent.match(/const sampleArtifactUrl = "([^"]+)";/)?.[1] ?? ''}`,
  fixture.artifact.files.artifact.path,
  'proof artifact link must match the manifest artifact path',
);
assert.match(
  proofComponent,
  /<a href=\{sampleArtifactUrl\}[^>]*>[\s\S]*?View artifact<\/a>/,
  'proof artifact anchor must reference the published artifact URL constant',
);
assert.match(
  proofComponent,
  /<a href=\{sampleDiffUrl\}[^>]*>[\s\S]*?View textual diff<\/a>/,
  'proof diff anchor must reference the published diff URL constant',
);
assert.match(
  proofComponent,
  /const sourceEvidenceUrl = evidence\.kind === "ast_parse" \? sampleAfterBlobUrl : sampleDiffUrl;/,
  'parser-backed topology evidence must link to its checked-in Git post-image',
);
assert.match(
  proofComponent,
  /const sourceEvidenceLabel = evidence\.kind === "ast_parse" \? "Git post-image" : "Textual diff";/,
  'selected evidence must identify whether its source link is a Git post-image or textual diff',
);
assert.match(
  proofComponent,
  /href=\{sourceEvidenceUrl\} aria-label=\{`\$\{sourceEvidenceLabel\}: \$\{sourceRange\}`\}>\{sourceRange\}<\/a>/,
  'selected evidence range must use the source-evidence URL',
);
assert.match(
  proofComponent,
  /href=\{sampleBeforeBlobUrl\}>View Git pre-image<\/a>/,
  'selected evidence panel must expose the checked-in Git pre-image',
);
assert.match(
  proofComponent,
  /href=\{sampleAfterBlobUrl\}>View Git post-image<\/a>/,
  'selected evidence panel must expose the checked-in Git post-image',
);
const vite = await createServer({
  appType: 'custom',
  server: { middlewareMode: true },
});
try {
  const { default: DiffGraphProof } = await vite.ssrLoadModule('/src/components/DiffGraphProof.tsx');
  const renderedProof = renderToStaticMarkup(createElement(DiffGraphProof));
  assert(renderedProof.includes('Artifact SHA-256'), 'rendered proof must label the canonical artifact digest');
  assert(renderedProof.includes(fixture.artifact.files.artifact.sha256), 'rendered proof must surface the canonical artifact digest');
  assert(renderedProof.includes('Diff SHA-256'), 'rendered proof must label the fixture diff digest');
  assert(renderedProof.includes(fixture.artifact.files.diff.sha256), 'rendered proof must surface the fixture diff digest');
  assert(renderedProof.includes('Working tree vs index (no commit range)'), 'rendered proof must name unstaged input semantics instead of inventing a commit range');
  assert(renderedProof.includes('Immutable Git blobs'), 'rendered proof must label immutable Git input provenance');
  const firstFileEvidence = JSON.parse(JSON.parse(publishedArtifact).files[0].evidence.find((entry) => entry.kind === 'git_diff_name_status').detail);
  assert(renderedProof.includes(firstFileEvidence.old_oid), 'rendered proof must surface the fixture pre-image blob identity');
  assert(renderedProof.includes(firstFileEvidence.new_oid), 'rendered proof must surface the fixture post-image blob identity');
} finally {
  await vite.close();
}
assert.equal(
  `public${proofComponent.match(/const sampleDiffUrl = "([^"]+)";/)?.[1] ?? ''}`,
  fixture.artifact.files.diff.path,
  'proof diff link must match the manifest diff path',
);

const artifact = JSON.parse(publishedArtifact);
const diff = await readFile(fixture.artifact.files.diff.path, 'utf8');
const digest = (algorithm, content) => createHash(algorithm).update(content).digest('hex');
const gitBlobOid = (content) => digest('sha1', Buffer.concat([Buffer.from(`blob ${Buffer.byteLength(content)}\0`), Buffer.from(content)]));

function parseCompleteModifiedFile(metadata, path) {
  const index = metadata.match(/^index ([0-9a-f]{7,40})\.\.([0-9a-f]{7,40})(?: \d{6})?$/m);
  assert(index, `fixture diff must retain an index line for ${path}`);

  const hunk = metadata.match(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@[^\n]*\n([\s\S]*)$/m);
  assert(hunk, `fixture diff must retain a complete unified hunk for ${path}`);
  const [, oldStart, oldCount = '1', newStart, newCount = '1', body] = hunk;
  assert.equal(oldStart, '1', `fixture diff must begin ${path}'s old content at line 1`);
  assert.equal(newStart, '1', `fixture diff must begin ${path}'s new content at line 1`);

  const oldLines = [];
  const newLines = [];
  let oldHasNewline = true;
  let newHasNewline = true;
  let previousSides = 0;
  for (const line of body.split('\n')) {
    if (line === '') continue;
    if (line.startsWith(' ')) {
      oldLines.push(line.slice(1));
      newLines.push(line.slice(1));
      oldHasNewline = true;
      newHasNewline = true;
      previousSides = 3;
    } else if (line.startsWith('-')) {
      oldLines.push(line.slice(1));
      oldHasNewline = true;
      previousSides = 1;
    } else if (line.startsWith('+')) {
      newLines.push(line.slice(1));
      newHasNewline = true;
      previousSides = 2;
    } else if (line === '\\ No newline at end of file') {
      assert(previousSides !== 0, `fixture diff has a misplaced newline marker for ${path}`);
      if (previousSides & 1) oldHasNewline = false;
      if (previousSides & 2) newHasNewline = false;
      previousSides = 0;
    } else {
      assert.fail(`fixture diff has an unsupported hunk line for ${path}: ${line}`);
    }
  }
  assert.equal(oldLines.length, Number(oldCount), `fixture diff must contain all old lines for ${path}`);
  assert.equal(newLines.length, Number(newCount), `fixture diff must contain all new lines for ${path}`);
  return {
    oldOid: index[1],
    newOid: index[2],
    oldContent: `${oldLines.join('\n')}${oldHasNewline ? '\n' : ''}`,
    newContent: `${newLines.join('\n')}${newHasNewline ? '\n' : ''}`,
  };
}

assert.equal(artifact.schema_version, fixture.artifact.schemaVersion, 'artifact schema must match manifest');
assert.equal(artifact.wild_version, fixture.artifact.generator.replace('wild ', ''), 'artifact generator must match manifest');
assert.equal(artifact.diff_ref.repo_root, '/fixture/repository', 'fixture repository path must be sanitized');
assert.equal(artifact.metadata.llm_calls, 0, 'AI-off fixture must not record LLM calls');
assert.equal(artifact.metadata.privacy_tier, 'local', 'AI-off fixture must retain local privacy tier');
assert.deepEqual(artifact.metadata.cloud_providers_used, [], 'AI-off fixture must not record cloud providers');
assert.equal(artifact.metadata.llm_model, null, 'AI-off fixture must not record an LLM model');
assert.equal(artifact.summary, null, 'AI-off fixture must not publish AI prose as canonical output');
assert(diff.startsWith('diff --git '), 'fixture must retain Git diff evidence');
const diffEntries = [...diff.matchAll(/^diff --git a\/(.+?) b\/(.+?)\n([\s\S]*?)(?=^diff --git |(?![\s\S]))/gm)].map(
  ([, oldPath, newPath, metadata]) => ({
    paths: [oldPath, newPath],
    oldPath,
    newPath,
    metadata,
    status: /^new file mode /m.test(metadata)
      ? 'A'
      : /^deleted file mode /m.test(metadata)
        ? 'D'
        : /^rename (?:from|to) /m.test(metadata) || oldPath !== newPath
          ? 'R'
          : 'M',
  }),
);
assert(diffEntries.length > 0, 'fixture diff must identify at least one changed path');
for (const file of artifact.files) {
  assert(
    diffEntries.some((entry) => entry.status === 'M' && entry.paths.includes(file.path)),
    `artifact file ${file.path} must be independently recorded as modified in the fixture diff`,
  );
  const gitEvidence = file.evidence?.find((entry) => entry.kind === 'git_diff_name_status');
  assert(gitEvidence, `artifact file ${file.path} must retain Git diff name-status evidence`);
  const gitDetail = JSON.parse(gitEvidence.detail);
  assert.equal(gitDetail.status, 'M', `artifact file ${file.path} must retain modified status`);
  assert.equal(gitDetail.new_path, file.path, `artifact file ${file.path} must retain its new path`);
  assert.match(gitDetail.old_oid, /^[0-9a-f]{40}$/, `artifact file ${file.path} must retain its old Git blob`);
  assert.match(gitDetail.new_oid, /^[0-9a-f]{40}$/, `artifact file ${file.path} must retain its new Git blob`);
  assert.match(gitDetail.old_sha256, /^[0-9a-f]{64}$/, `artifact file ${file.path} must retain its old SHA-256 evidence`);
  assert.match(gitDetail.new_sha256, /^[0-9a-f]{64}$/, `artifact file ${file.path} must retain its new SHA-256 evidence`);
  const diffEntry = diffEntries.find((entry) => entry.status === 'M' && entry.newPath === file.path);
  const diffFile = parseCompleteModifiedFile(diffEntry.metadata, file.path);
  assert(gitDetail.old_oid.startsWith(diffFile.oldOid), `artifact file ${file.path} old blob must match its abbreviated diff index`);
  assert(gitDetail.new_oid.startsWith(diffFile.newOid), `artifact file ${file.path} new blob must match its abbreviated diff index`);
  assert.equal(gitDetail.old_oid, gitBlobOid(diffFile.oldContent), `artifact file ${file.path} old blob must match its old content`);
  assert.equal(gitDetail.new_oid, gitBlobOid(diffFile.newContent), `artifact file ${file.path} new blob must match its new content`);
  assert.equal(beforeBlob, diffFile.oldContent, `published pre-image must match ${file.path}'s Git pre-image`);
  assert.equal(afterBlob, diffFile.newContent, `published post-image must match ${file.path}'s Git post-image`);
  assert.equal(gitBlobOid(beforeBlob), gitDetail.old_oid, `published pre-image must retain ${file.path}'s old Git blob`);
  assert.equal(gitBlobOid(afterBlob), gitDetail.new_oid, `published post-image must retain ${file.path}'s new Git blob`);
  assert.equal(gitDetail.old_sha256, digest('sha256', diffFile.oldContent), `artifact file ${file.path} old SHA-256 must match its old content`);
  assert.equal(gitDetail.new_sha256, digest('sha256', diffFile.newContent), `artifact file ${file.path} new SHA-256 must match its new content`);
}

const modifiedFiles = new Map();
for (const file of artifact.files) {
  const diffEntry = diffEntries.find((entry) => entry.status === 'M' && entry.newPath === file.path);
  const diffFile = parseCompleteModifiedFile(diffEntry.metadata, file.path);
  const gitEvidence = file.evidence.find((entry) => entry.kind === 'git_diff_name_status');
  modifiedFiles.set(file.path, {
    lineCount: diffFile.newContent.split('\n').length - (diffFile.newContent.endsWith('\n') ? 1 : 0),
    newOid: JSON.parse(gitEvidence.detail).new_oid,
  });
}

for (const entry of [...artifact.symbols, ...artifact.relationships]) {
  const parserEvidence = entry.evidence?.filter((item) => item.kind === 'ast_parse') ?? [];
  assert(parserEvidence.length > 0, `${entry.id} must retain Tree-sitter parser evidence`);
  for (const evidence of parserEvidence) {
    assert.equal(typeof evidence.file, 'string', `${entry.id} parser evidence must identify its file`);
    const file = modifiedFiles.get(evidence.file);
    assert(file, `${entry.id} parser evidence must refer to a modified fixture file`);
    assert(Number.isInteger(evidence.line_start) && Number.isInteger(evidence.line_end), `${entry.id} parser evidence must retain integer line bounds`);
    assert(evidence.line_start >= 1 && evidence.line_end >= evidence.line_start && evidence.line_end <= file.lineCount, `${entry.id} parser evidence lines must be within the reconstructed post-image`);
    const blob = evidence.detail.match(/(?:^|;)blob=([0-9a-f]{40})(?:;|$)/)?.[1];
    assert.equal(blob, file.newOid, `${entry.id} parser evidence blob must match the Git post-image`);
  }
}

for (const symbol of artifact.symbols) {
  const evidence = symbol.evidence.find((item) => item.kind === 'ast_parse');
  assert.deepEqual(symbol.location, { file: evidence.file, line_start: evidence.line_start, line_end: evidence.line_end }, `${symbol.id} location must match its parser evidence`);
}

assert(artifact.files.length > 0 && artifact.symbols.length > 0 && artifact.relationships.length > 0, 'fixture must contain usable structural topology');
const fileIds = new Set(artifact.files.map((entry) => entry.id));
const topologyIds = new Set([...artifact.files, ...artifact.symbols].map((entry) => entry.id));
for (const symbol of artifact.symbols) {
  assert.equal(symbol.analysis_source, 'structural', `${symbol.id} must remain deterministically structural`);
  assert(fileIds.has(symbol.file_id), `${symbol.id} must reference a fixture file node`);
  assert(symbol.evidence.length > 0 && symbol.evidence.every((entry) => entry.kind === 'ast_parse'), `${symbol.id} must retain parser-only topology evidence`);
}
for (const relationship of artifact.relationships) {
  assert.equal(relationship.analysis_source, 'structural', `${relationship.id} must remain deterministically structural`);
  assert(topologyIds.has(relationship.source_id), `${relationship.id} source must reference fixture topology`);
  assert(topologyIds.has(relationship.target_id), `${relationship.id} target must reference fixture topology`);
  assert(relationship.evidence.length > 0 && relationship.evidence.every((entry) => entry.kind === 'ast_parse'), `${relationship.id} must retain parser-only topology evidence`);
}

console.log(`Validated daily-driver fixture ${fixture.fixtureVersion} (${fixture.artifact.schemaVersion}, ${fixture.artifact.mode}).`);
