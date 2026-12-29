import { hasOffer, statusLabel } from './selection.js?v=1'

function cell(value) {
  // Always quote text. Protect leading formula markers even after whitespace.
  let text = String(value ?? '').replace(/[\u0000-\u001f\u007f]/gu, ' ')
  if (/^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

function rubles(kopecks) {
  if (!Number.isSafeInteger(kopecks) || kopecks < 0)
    throw new RangeError('Expected a non-negative integer amount in kopecks')
  return Math.floor(kopecks / 100) + ',' + String(kopecks % 100).padStart(2, '0')
}

export function positionsCsv(items) {
  const headers = [
    'Позиция заявки',
    'Статус',
    'Количество',
    'Единица',
    'Предложение поставщика',
    'Артикул',
    'Цена за единицу, ₽',
    'Сумма, ₽',
    'Срок отгрузки',
  ]
  const rows = items.map((item) => {
    const offer = hasOffer(item)
    return [
      item.clientName,
      statusLabel[item.status],
      item.quantity,
      item.unit,
      offer ? item.supplierName : '',
      offer ? item.supplierSku : '',
      offer ? rubles(item.unitPriceKopecks) : '',
      offer ? rubles(item.lineTotalKopecks) : '',
      offer ? item.shippingEta : '',
    ]
  })
  // UTF-8 BOM, semicolons and a decimal comma for Russian spreadsheet locales.
  const lines = [headers, ...rows].map((row) => row.map(cell).join(';'))
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}
