import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  amountKopecks,
  forScenario,
  hasOffer,
  selectItems,
  selectionTotals,
} from '../selection.js'

const order = JSON.parse(readFileSync(new URL('../order.json', import.meta.url)))
const positions = forScenario(order.items, 1)
const ids = (query, filter = 'all') =>
  selectItems(positions, filter, query).map((item) => item.id)

test('search by supplier code tolerates spacing, dash variants and case', () => {
  for (const query of ['DEMO-009', 'DEMO 009', 'demo009', 'demo – 009']) {
    assert.deepEqual(ids(query), [9])
  }
})

test('search matches all terms in any order across visible names and codes', () => {
  assert.deepEqual(ids('ду 110 муфта'), [6])
  assert.deepEqual(ids('тройник DN160 × 110'), [10])
  assert.deepEqual(ids('160х110 45'), [10])
  assert.deepEqual(ids('DN160/110'), [10])
  assert.deepEqual(ids('   sN4   3000 мм  '), [1, 8])
  assert.deepEqual(ids('клапан 009'), [9])
  assert.deepEqual(ids('Труба DEMO-009'), [])
  assert.deepEqual(ids('--'), [])
  assert.deepEqual(ids('   '), order.items.map((item) => item.id))
})

test('status filter and text search intersect without changing the invoice', () => {
  assert.deepEqual(ids('тройник', 'matched'), [5])
  assert.deepEqual(ids('тройник', 'pending'), [10])
  assert.deepEqual(ids('клапан', 'pending'), [])
  assert.equal(amountKopecks(selectItems(positions, 'all', 'тройник')), 588000)
  assert.equal(amountKopecks(positions), 13178600)
  assert.equal(amountKopecks(positions), order.totalKopecks)
  assert.equal(amountKopecks([]), 0)
})

test('the first scenario hides offer data even when searching for a SKU', () => {
  const received = forScenario(order.items, 0)
  assert.equal(received.filter(hasOffer).length, 0)
  assert.equal(amountKopecks(received), 0)
  assert.deepEqual(selectItems(received, 'all', 'DEMO-009'), [])
  assert.deepEqual(selectItems(received, 'all', 'sinikon'), [])
  assert.equal(selectItems(received, 'all', 'клапан').length, 1)
  assert.equal(received[0].supplierSku, undefined)
  assert.equal(received[0].lineTotalKopecks, undefined)
  assert.equal(positions[0].supplierSku, 'DEMO-001')
})

test('availability changes independently of payment and preserves kopecks', () => {
  const ready = forScenario(order.items, 2)
  assert.equal(positions.at(-1).status, 'pending')
  assert.equal(ready.at(-1).status, 'unavailable')
  assert.equal(selectItems(ready, 'pending', '').length, 1)
  assert.deepEqual(forScenario(order.items, 3), ready)
  assert.equal(amountKopecks(ready), order.totalKopecks)
  const two = [1, 99].map((value) => ({ status: 'matched', lineTotalKopecks: value }))
  assert.equal(amountKopecks(two), 100)
})

test('the comparison sheet counts and prices only the visible rows', () => {
  const tees = selectItems(positions, 'all', 'тройник')
  assert.deepEqual(selectionTotals(tees), { quoted: 1, unquoted: 1, kopecks: 588000 })
  assert.deepEqual(selectionTotals(positions), {
    quoted: 9,
    unquoted: 1,
    kopecks: order.totalKopecks,
  })
  assert.deepEqual(selectionTotals(selectItems(positions, 'matched', 'тройник')), {
    quoted: 1,
    unquoted: 0,
    kopecks: 588000,
  })
})

test('an absent price, a zero quote and an empty selection are distinct', () => {
  assert.deepEqual(selectionTotals([]), { quoted: 0, unquoted: 0, kopecks: null })
  assert.deepEqual(selectionTotals([{ status: 'matched', lineTotalKopecks: 0 }]), {
    quoted: 1,
    unquoted: 0,
    kopecks: 0,
  })
  for (const stage of [0, 1, 2, 3]) {
    const missing = selectItems(forScenario(order.items, stage), 'pending', '')
    assert.deepEqual(selectionTotals(missing), {
      quoted: 0,
      unquoted: stage === 0 ? 10 : 1,
      kopecks: null,
    })
  }
})
