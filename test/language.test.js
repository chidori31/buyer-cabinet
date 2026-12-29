import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { positionsCsv } from '../csv.js'
import { translateItems } from '../language.js'
import { amountKopecks, forScenario, hasOffer, selectItems } from '../selection.js'
import { linkForView, viewFromHash } from '../share.js'

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
const order = JSON.parse(read('order.json'))
const show = (scenario) => translateItems(forScenario(order.items, scenario), 'en')

test('a language switch keeps the same ten lines, units, confirmed offer IDs and total', () => {
  for (const stage of [0, 1, 2, 3]) {
    const original = forScenario(order.items, stage)
    const english = show(stage)
    const facts = (rows) => rows.map(({ id, quantity, status, supplierSku, unitPriceKopecks, lineTotalKopecks }) =>
      [id, quantity, status, supplierSku, unitPriceKopecks, lineTotalKopecks])
    assert.deepEqual(facts(english), facts(original))
    assert.deepEqual(translateItems(original, 'ru'), original)
    assert.equal(amountKopecks(english), stage ? order.totalKopecks : 0)
    for (const item of english) {
      assert.ok(item.clientName)
      assert.equal(item.unit, 'pcs')
      assert.doesNotMatch(item.clientName, /\p{Script=Cyrillic}/u)
      if (hasOffer(item)) {
        assert.ok(item.supplierName)
        assert.match(item.shippingEta, /^\d+-\d+ business days after payment$/)
      } else {
        for (const key of ['supplierName', 'supplierSku', 'unitPriceKopecks', 'lineTotalKopecks', 'shippingEta'])
          assert.ok(!(key in item))
      }
    }
  }
  assert.deepEqual(order, JSON.parse(read('order.json')))
})

test('English search matches a customer name and never reveals an unconfirmed offer', () => {
  const tees = selectItems(show(1), 'all', 'TEE')
  assert.deepEqual(tees.map((item) => item.id), [5, 10])
  assert.equal(amountKopecks(tees), 588000)
  assert.equal(selectItems(show(0), 'all', 'sinikon').length, 0)
  assert.equal(selectItems(show(0), 'all', 'DEMO-009').length, 0)
  assert.equal(selectItems(show(1), 'all', 'sinikon').length, 1)
  assert.equal(selectItems(show(2), 'pending', '160x110 tee')[0].status, 'unavailable')
  assert.equal(selectItems(show(3), 'matched', 'check valve demo 009')[0].id, 9)
})

test('English CSV uses quoted comma-separated fields and decimal points', () => {
  const tees = selectItems(show(1), 'all', 'tee')
  const csv = positionsCsv(tees, 'en')
  assert.ok(csv.startsWith('\uFEFF"Requested item","Status","Quantity"'))
  assert.match(csv, /"980\.00","5880\.00"/)
  assert.match(csv, /"Pending","4","pcs","","","","",""\r\n$/)
  assert.doesNotMatch(csv, /\p{Script=Cyrillic}/u)
  for (const value of [order.payer.email, order.payer.inn, order.payer.name]) assert.ok(!csv.includes(value))
  assert.doesNotMatch(positionsCsv(show(0), 'en'), /DEMO-|2038\.00|Sinikon|after payment/i)
  assert.match(positionsCsv(show(3), 'en'), /"Unavailable"/)
  const quoted = positionsCsv([{ ...tees[0], clientName: '=one, "two"\nthree' }], 'en')
  assert.match(quoted, /"'=one, ""two"" three"/)
})

test('both entry points provide matching controls, canonical URLs and alternate languages', () => {
  const root = 'https://chidori31.github.io/buyer-cabinet/'
  const ids = (page) => [...page.matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  const ru = read('index.html')
  const en = read('en/index.html')
  assert.deepEqual(ids(en), ids(ru))
  for (const [page, lang, url] of [[ru, 'ru', root], [en, 'en', root + 'en/']]) {
    assert.ok(page.includes(`<html lang="${lang}">`))
    assert.ok(page.includes(`rel="canonical" href="${url}"`))
    assert.ok(page.includes(`hreflang="en" href="${root}en/"`))
    assert.ok(page.includes(`hreflang="ru" href="${root}"`))
    assert.ok(page.includes('id="language"'))
    const link = linkForView(url + '?name=personal#old', 3, 'pending')
    assert.equal(link, url + '#paid/pending')
    assert.deepEqual(viewFromHash(new URL(link).hash), { scenario: 3, filter: 'pending' })
  }
})
