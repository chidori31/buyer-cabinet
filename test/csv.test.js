import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { positionsCsv } from '../csv.js'
import { forScenario, selectItems } from '../selection.js'

const { items, payer } = JSON.parse(readFileSync(new URL('../order.json', import.meta.url)))
const positions = forScenario(items, 1)

test('filtered CSV includes only visible positions in the same order', () => {
  const csv = positionsCsv(selectItems(positions, 'all', 'тройник'))
  assert.ok(csv.startsWith('\uFEFF"Позиция заявки";'))
  const [, first, second, end] = csv.split('\r\n')
  assert.equal(end, '')
  assert.match(first, /"DEMO-005";"980,00";"5880,00"/)
  assert.match(second, /"Ждёт подбора";"4";"шт\.";"";"";"";"";""$/)
  assert.doesNotMatch(csv, /DEMO-009|131786/)
  for (const value of [payer.name, payer.email, payer.inn]) assert.ok(!csv.includes(value))
})

test('received and unavailable items keep their original names but no offer fields', () => {
  const received = positionsCsv(forScenario(items, 0))
  assert.equal(received.split('\r\n').length, 12)
  assert.match(received, /Клапан обратный DN110/)
  assert.doesNotMatch(received, /DEMO-|2038,00|рабочих дня|Sinikon/)
  assert.match(positionsCsv(forScenario(items, 2)), /"Нет в наличии"/)
  assert.doesNotMatch(positionsCsv([{ ...items[0], status: 'pending' }]), /DEMO-|2038,00/)
})

test('escapes separators, quotes and line breaks and keeps one physical row per item', () => {
  const csv = positionsCsv([{ ...items[0], clientName: 'Труба; "А"\nвторая строка' }])
  assert.match(csv, /"Труба; ""А"" вторая строка"/)
  assert.equal(csv.split('\n').length, 3)
})

test('treats common spreadsheet formula prefixes as literal text', () => {
  for (const prefix of ['=', '+', '-', '@', ' \t=', '\u200B+', '＝', '\n@']) {
    const row = positionsCsv([{ ...items[0], clientName: prefix + '1+1' }]).split('\r\n')[1]
    assert.ok(row.startsWith("\"'"))
  }
})

test('amounts retain cents and zero is distinct from an absent price', () => {
  const csv = positionsCsv([{ ...items[0], unitPriceKopecks: 0, lineTotalKopecks: 1005 }])
  assert.match(csv, /"0,00";"10,05"/)
  assert.throws(() => positionsCsv([{ ...items[0], unitPriceKopecks: null }]), RangeError)
})
