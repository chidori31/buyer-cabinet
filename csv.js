import { hasOffer, statusLabel } from './selection.js?v=1'
import { englishStatus } from './language.js?v=1'

function cell(value) {
  // Always quote text. Protect leading formula markers even after whitespace.
  let text = String(value ?? '').replace(/[\u0000-\u001f\u007f]/gu, ' ')
  if (/^[\s\p{Cf}]*[=+@\-＝＋＠－]/u.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

function rubles(kopecks, decimal) {
  if (!Number.isSafeInteger(kopecks) || kopecks < 0)
    throw new RangeError('Expected a non-negative integer amount in kopecks')
  return Math.floor(kopecks / 100) + decimal + String(kopecks % 100).padStart(2, '0')
}

export function positionsCsv(items, language = 'ru') {
  const english = language === 'en'
  const decimal = english ? '.' : ','
  const labels = english ? englishStatus : statusLabel
  const headers = english ? [
    'Requested item',
    'Status',
    'Quantity',
    'Unit',
    'Supplier offer',
    'SKU',
    'Unit price (RUB)',
    'Total (RUB)',
    'Shipping estimate',
  ] : [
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
      labels[item.status],
      item.quantity,
      item.unit,
      offer ? item.supplierName : '',
      offer ? item.supplierSku : '',
      offer ? rubles(item.unitPriceKopecks, decimal) : '',
      offer ? rubles(item.lineTotalKopecks, decimal) : '',
      offer ? item.shippingEta : '',
    ]
  })
  // Keep the UTF-8 BOM and use the spreadsheet separators for each locale.
  const lines = [headers, ...rows].map((row) => row.map(cell).join(english ? ',' : ';'))
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}
