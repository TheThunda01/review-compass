import assert from 'node:assert/strict';
import test from 'node:test';
import { bookmarkTab, fragmentTarget } from '../review-compass-showcase/src/navigation.mjs';

test('empty or malformed fragments never trigger an empty DOM lookup', () => {
  const root = {getElementById: () => assert.fail('Unexpected lookup')};
  for (const hash of ['', '#', '#%', '#%FF', 'tab-flow']) {
    assert.equal(fragmentTarget(hash, root), null);
  }
});

test('encoded tab and source links resolve using the literal ID', () => {
  const root = {getElementById: id => id};
  assert.equal(fragmentTarget('#tab%2Dflow', root), 'tab-flow');
  assert.equal(fragmentTarget('#pmid%2D22829486', root), 'pmid-22829486');
  assert.equal(fragmentTarget('#a%252Db', root), 'a%2Db');
});

test('tab changes replace the current bookmark and keep draft text out', () => {
  const calls = [];
  const browser = {
    location: {hash: '#tab-flow', protocol: 'http:'},
    history: {state: {position: 4}, replaceState: (...args) => calls.push(args)}
  };
  bookmarkTab('tab-flow', browser);
  bookmarkTab('tab-search', browser);
  bookmarkTab('draft question', browser);
  browser.location.protocol = 'file:';
  bookmarkTab('tab-audit', browser);
  assert.deepEqual(calls, [[{position: 4}, '', '#tab-search']]);
});

test('rapid keyboard navigation still works if history updates are limited', () => {
  const browser = {
    location: {hash: '', protocol: 'https:'},
    history: {replaceState() { throw new DOMException('Busy', 'SecurityError'); }}
  };
  assert.doesNotThrow(() => bookmarkTab('tab-flow', browser));
  browser.history.replaceState = () => { throw new Error('Unexpected'); };
  assert.throws(() => bookmarkTab('tab-flow', browser), /Unexpected/);
});
