import assert from 'node:assert/strict'
import test from 'node:test'
import { linkForView, viewFromHash } from '../share.js'

const base = 'https://chidori31.github.io/buyer-cabinet/'

test('all four scenarios and three filters round-trip', () => {
  const names = ['received', 'picking', 'ready', 'paid']
  for (const [scenario, name] of names.entries()) {
    for (const filter of ['all', 'matched', 'pending']) {
      const expected = '#' + name + (filter === 'all' ? '' : '/' + filter)
      const link = linkForView(base, scenario, filter)
      assert.equal(link, base + expected)
      assert.deepEqual(viewFromHash(new URL(link).hash), { scenario, filter })
    }
  }
})

test('links include no typed query, incoming parameters, old fragment or credentials', () => {
  const page = 'https://reader:example@example.org/demo/index.html?q=private#ready?x=1'
  assert.equal(linkForView(page, 3, 'pending'), 'https://example.org/demo/index.html#paid/pending')
  assert.throws(() => linkForView(base, 4, 'all'), RangeError)
  assert.throws(() => linkForView(base, 0, 'all?query'), RangeError)
})

test('empty and unrecognized links restore the original view without partial matches', () => {
  for (const hash of [
    '', 'ready', '#ready/pending/extra', '#paid/missing', '#ready/', '#<tag>',
    '#paid%2Fpending', '#paid?matched', '#all', '#__proto__', '#3', '#received/matched?foo',
  ]) {
    assert.deepEqual(viewFromHash(hash), { scenario: 1, filter: 'all' })
  }
})
