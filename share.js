// Public demo links carry just two known choices. Never serialize the order or the search.
const scenarios = ['received', 'picking', 'ready', 'paid']
const filters = ['all', 'matched', 'pending']

export function linkForView(page, scenario, filter) {
  if (!Number.isInteger(scenario) || !scenarios[scenario] || !filters.includes(filter))
    throw new RangeError('Unknown order view')
  const url = new URL(page)
  url.username = ''
  url.password = ''
  url.search = ''
  url.hash = scenarios[scenario] + (filter === 'all' ? '' : '/' + filter)
  return url.href
}

export function viewFromHash(hash) {
  const [name, filter = 'all', extra] = hash.slice(1).split('/')
  const scenario = scenarios.indexOf(name)
  if (hash.startsWith('#') && scenario >= 0 && filters.includes(filter) && extra === undefined)
    return { scenario, filter }
  return { scenario: 1, filter: 'all' }
}
