import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const site = new URL('review-compass-showcase/', root);
const read = url => readFileSync(url, 'utf8');
const audit = JSON.parse(read(new URL('docs/reference-audit.json', root)));

test('local pages keep the resource policy and the deployment adds HTTPS upgrades', () => {
  const config = JSON.parse(read(new URL('vercel.json', site)));
  const headers = config.headers.find(rule => rule.source === '/(.*)').headers;
  const deployed = headers.find(item => item.key === 'Content-Security-Policy').value.split('; ');
  const upgrade = 'upgrade-insecure-requests';
  assert.ok(deployed.includes(upgrade));
  const shared = deployed.filter(rule => rule !== upgrade).sort();
  for (const directive of ["default-src 'self'", "script-src 'self'", "connect-src 'none'", "form-action 'none'"]) {
    assert.ok(shared.includes(directive), directive);
  }
  for (const file of readdirSync(site).filter(name => name.endsWith('.html'))) {
    const html = read(new URL(file, site));
    const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
    assert.ok(policy, file);
    assert.deepEqual(policy[1].split('; ').sort(), shared, file);
    assert.doesNotMatch(html, /(?:src|href)="http:\/\//i, file);
  }
});

test('the annotated bibliography and the browser guide match the source list', () => {
  const render = fileURLToPath(new URL('tools/render-references.mjs', root));
  execFileSync(process.execPath, [render, '--check']);
});

test('the reference list works without a script and preserves every public citation ID', () => {
  const page = read(new URL('references.html', site));
  const articles = [...page.matchAll(/<article id="([^"]+)"[^>]*data-source[^>]*>/g)];
  const expected = audit.references.map(ref => ref.id).sort();
  assert.deepEqual(articles.map(match => match[1]).sort(), expected);
  assert.equal(articles.some(match => /\bhidden\b/.test(match[0])), false);
  for (const ref of audit.references) {
    assert.ok(page.includes(`href="${ref.url.replaceAll('&', '&amp;')}"`), ref.id);
    if (ref.pmid) assert.ok(page.includes(`https://pubmed.ncbi.nlm.nih.gov/${ref.pmid}/`), ref.id);
  }
});

test('each navigation link finds a distinct target on the destination page', () => {
  const files = readdirSync(site).filter(path => path.endsWith('.html'));
  const pages = new Map(files.map(name => {
    const url = new URL(name, site);
    const source = read(url);
    const ids = [...source.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, `duplicate id in ${name}`);
    assert.equal((source.match(/aria-current="page"/g) || []).length, 1, name);
    return [url.pathname, {source, ids: new Set(ids)}];
  }));
  for (const [file, {source}] of pages) {
    for (const [, href] of source.matchAll(/<a\s[^>]*?href="([^"]+)"/g)) {
      const dest = new URL(href, new URL(file, site));
      if (!dest.href.startsWith(site.href) || !dest.pathname.endsWith('.html')) continue;
      assert.ok(pages.has(dest.pathname), `${file} links to missing ${href}`);
      if (dest.hash) {
        assert.ok(pages.get(dest.pathname).ids.has(decodeURIComponent(dest.hash.slice(1))), `${file} links to missing ${href}`);
      }
    }
  }
});

test('the worked questions have row headers and link to the corresponding guidance', () => {
  const guide = read(new URL('README.md', root));
  assert.match(guide, /^### One topic, four review questions$/m);
  const page = read(new URL('review-types.html', site));
  const example = page.match(/<table[^>]+aria-labelledby="frame-title"[^>]*>([\s\S]*?)<\/table>/)[1];
  const sources = [
    ['PICO', 'cochrane-02'], ['PCC', 'jbi-question'],
    ['SPIDER', 'pmid-22829486'], ['CMO', 'pmid-23360677']
  ];
  assert.equal((example.match(/scope="col"/g) || []).length, 3);
  const rows = [...example.matchAll(/<th [^>]*scope="row"[^>]*>([\s\S]*?)<\/tr>/g)];
  assert.equal(rows.length, sources.length);
  for (const [index, [name, id]] of sources.entries()) {
    const row = rows[index][1];
    assert.ok(row.includes(`href="./references.html#${id}">${name}</a>`));
    assert.ok(audit.references.some(ref => ref.id === id));
    assert.equal((row.match(/<td role="cell">/g) || []).length, 2);
    const question = row.match(/Example question<\/span>([^<]+\?)<\/td>/)[1];
    const exampleLine = guide.split('\n').find(line => line.startsWith(`| [${name}](docs/references.md#${id})`));
    assert.ok(exampleLine?.includes(question), `Missing or inconsistent ${name} question in README`);
  }
});
