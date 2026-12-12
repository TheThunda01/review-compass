import {readFileSync, writeFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const file = path => new URL(path, root);
const read = path => readFileSync(file(path), 'utf8').replaceAll('\r\n', '\n');
const htmlPath = 'review-compass-showcase/references.html';
const docsPath = 'docs/references.md';
const {references, topics, review_date: reviewed} = JSON.parse(read('docs/reference-audit.json'));

const access = {
  abstract: 'Abstract',
  official_documentation: 'Official documentation',
  full_text: 'Full text',
  metadata_only: 'Citation only',
};
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const byId = new Map(references.map(ref => [ref.id, ref]));
const ordered = topics.flatMap(topic => topic.sources);
if (new Set(ordered).size !== ordered.length || ordered.length !== references.length ||
    byId.size !== references.length || ordered.some(id => !byId.has(id))) {
  throw new Error('Assign each source to exactly one topic.');
}
const ids = [...topics.map(topic => topic.id), ...ordered];
if (new Set(ids).size !== ids.length || ids.some(id => !/^[a-z0-9-]+$/.test(id))) {
  throw new Error('Use distinct, stable links for topics and sources.');
}
for (const ref of references) {
  if (!Object.hasOwn(access, ref.access_level) || new URL(ref.url).protocol !== 'https:') {
    throw new Error(`Check the access label and source URL for ${ref.id}.`);
  }
  if (ref.pmid && !/^\d+$/.test(ref.pmid)) throw new Error(`Invalid PubMed ID for ${ref.id}.`);
}

function credit(ref) {
  const author = `${ref.authors}${ref.year ? ` (${ref.year})` : ''}`;
  const volume = `${ref.volume || ''}${ref.issue ? `(${ref.issue})` : ''}`;
  const issue = [ref.journal, volume, ref.pages?.replace(/(\d)-(?=\d)/g, '$1–')].filter(Boolean).join(', ');
  const version = ref.version && (/^\d/.test(ref.version) ? `Handbook ${ref.version}` : ref.version);
  return [author, issue, version].filter(Boolean).join(' · ');
}

function htmlEntry(ref) {
  const {id, pmid, url, title} = ref;
  const citation = pmid
    ? ` · <a href="https://pubmed.ncbi.nlm.nih.gov/${pmid}/">PMID ${pmid}</a>`
    : '';
  const limits = ref.limitations.map(note => `              <p class="source-note">${escape(note)}</p>`);
  return [
    `            <article id="${id}" tabindex="-1" data-source>`,
    `              <p class="source-credit">${escape(credit(ref))}</p>`,
    `              <h3><a href="${escape(url)}">${escape(title)}</a></h3>`,
    `              <p>${escape(ref.supported_claims.join(' '))}</p>`,
    ...limits,
    `              <p class="source-record">Checked ${escape(ref.checked_on)} · ${access[ref.access_level]}${citation}</p>`,
    '            </article>',
  ].join('\n');
}

const index = topics.map(({id, title, sources}) =>
  `          <a href="#${id}">${escape(title)} <span>${sources.length}</span></a>`).join('\n');
const sections = topics.map(({id, title, sources}) => [
  `          <section id="${id}" tabindex="-1" data-topic aria-labelledby="${id}-heading">`,
  `            <h2 id="${id}-heading">${escape(title)}</h2>`,
  ...sources.map(key => htmlEntry(byId.get(key))),
  '            <a class="return-link" href="#sources">Back to topics ↑</a>',
  '          </section>',
].join('\n')).join('\n');

function mdEntry(ref) {
  const pmid = ref.pmid ? ` · [PMID ${ref.pmid}](https://pubmed.ncbi.nlm.nih.gov/${ref.pmid}/)` : '';
  const doi = ref.doi ? ` · DOI ${ref.doi}` : '';
  return [
    `<a id="${ref.id}"></a>`,
    `### [${ref.title}](${ref.url})`,
    '',
    `${credit(ref)}${doi}${pmid}`,
    '',
    `${ref.supported_claims.join(' ')} ${ref.limitations.join(' ')}`.trim(),
    '',
    `*${access[ref.access_level]} checked on ${ref.checked_on}.*`,
  ].join('\n');
}

const contents = topics.map(({id, title}) => `[${title}](#${id})`).join(' · ');
const markdown = [
  '# References and source roles',
  `The [source audit](reference-audit.json) records what was checked and when. The latest review was on ${reviewed}. Each entry identifies the material consulted, including cases where only an abstract or citation was available.`,
  contents,
  ...topics.flatMap(({id, title, sources}) => [
    `<a id="${id}"></a>\n## ${title}`,
    ...sources.map(key => mdEntry(byId.get(key))),
  ]),
].join('\n\n') + '\n';

// Leave the introduction, navigation and search controls editable as ordinary HTML.
function replaceRegion(page, name, body) {
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const before = page.indexOf(start);
  const after = page.indexOf(end);
  if (before < 0 || after < before || before !== page.lastIndexOf(start) || after !== page.lastIndexOf(end)) {
    throw new Error(`Check the ${name} markers in ${htmlPath}.`);
  }
  return page.slice(0, before + start.length) + '\n' + body + '\n        ' + page.slice(after);
}

const original = read(htmlPath);
const page = replaceRegion(replaceRegion(original, 'topics', index), 'entries', sections);
for (const [path, expected] of [[htmlPath, page], [docsPath, markdown]]) {
  if (process.argv.includes('--check')) {
    if (read(path) !== expected) throw new Error(`Run node tools/render-references.mjs to update ${path}.`);
  } else {
    writeFileSync(file(path), expected);
  }
}
