import { fragmentTarget } from './navigation.mjs';

// Leave every source and topic link available if scripts are blocked.
const input = document.querySelector('#source-query');
const clear = document.querySelector('#source-reset');
const count = document.querySelector('#source-count');

function normalize(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const groups = [...document.querySelectorAll('[data-topic]')].map(section => {
  const heading = section.querySelector('h2').textContent;
  const link = document.querySelector(`.topic-index a[href="#${section.id}"]`);
  const entries = [...section.querySelectorAll('[data-source]')].map(article => {
    const url = article.querySelector('h3 a').href;
    return {article, text: normalize(`${heading} ${article.textContent} ${url}`)};
  });
  return {section, entries, link};
});
const total = groups.reduce((sum, group) => sum + group.entries.length, 0);

function filterSources() {
  const terms = normalize(input.value).split(' ').filter(Boolean);
  let matched = 0;
  for (const {section, entries, link} of groups) {
    let shown = 0;
    for (const {article, text} of entries) {
      article.hidden = !terms.every(term => text.includes(term));
      if (!article.hidden) shown++;
    }
    section.hidden = link.hidden = shown === 0;
    link.querySelector('span').textContent = shown;
    matched += shown;
  }
  count.textContent = terms.length ? `${matched} of ${total} sources` : `All ${total} sources`;
  document.querySelector('#source-empty').hidden = matched !== 0;
}

function reset() {
  input.value = '';
  filterSources();
}

// A bookmark or history entry can refer to a source hidden by a later search.
function revealTarget() {
  const target = fragmentTarget(location.hash);
  if (target?.closest('[hidden]')) {
    reset();
    target.focus({preventScroll: true});
    target.scrollIntoView({block: 'start'});
  }
}

input.addEventListener('input', () => {
  filterSources();
  // A new query can hide a previous destination before its hashchange arrives.
  // Retire that fragment without putting search text into the URL or history.
  if (fragmentTarget(location.hash)?.closest('[hidden]')) {
    history.replaceState(history.state, '', location.href.split('#')[0]);
  }
});
clear.addEventListener('click', () => {
  reset();
  input.focus();
});
window.addEventListener('hashchange', revealTarget);
window.addEventListener('pageshow', () => {
  filterSources();
  revealTarget();
});
filterSources();
document.querySelector('#source-filter').hidden = false;
