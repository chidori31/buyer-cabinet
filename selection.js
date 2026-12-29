// Expose the same fields to the table, search and export in each demo state.
export function forScenario(items, scenario) {
  return items.map((item) => {
    if (scenario > 0 && item.status === 'matched') return item
    const { id, clientName, quantity, unit } = item
    return {
      id,
      clientName,
      quantity,
      unit,
      status: scenario >= 2 ? 'unavailable' : 'pending',
    }
  })
}

export const hasOffer = (item) => item.status === 'matched'

export function amountKopecks(items) {
  return items.reduce(
    (sum, item) => sum + (hasOffer(item) ? item.lineTotalKopecks : 0),
    0,
  )
}

// A quoted item can cost zero. Keep that separate from a view with no prices.
export function selectionTotals(items) {
  const quoted = items.filter(hasOffer).length
  return {
    quoted,
    unquoted: items.length - quoted,
    kopecks: quoted ? amountKopecks(items) : null,
  }
}

export const statusLabel = {
  matched: 'Подобрана',
  pending: 'Ждёт подбора',
  unavailable: 'Нет в наличии',
}

function normalize(text) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/(\d)\s*[хx×/]\s*(?=\d)/gu, '$1 ')
    .replace(/(?:ду|dn)\s*(?=\d)/gu, 'dn')
    .replace(/\bdemo[\s\p{Pd}]*(?=\d)/gu, 'demo')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

export function selectItems(items, filter, query) {
  const words = normalize(query).split(' ')
  if (query.trim() && !words[0]) return []
  return items.filter((item) => {
    const status = hasOffer(item) ? 'matched' : 'pending'
    if (filter !== 'all' && filter !== status) return false
    const text = normalize(
      [item.clientName, item.supplierName, item.supplierSku].join(' '),
    )
    return words.every((word) => text.includes(word))
  })
}
