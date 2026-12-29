import { drawing } from './parts.js'
import { positionsCsv } from './csv.js?v=2'
import { copy, englishStatus, translateItems } from './language.js?v=1'
import { linkForView, viewFromHash } from './share.js?v=1'
import {
  forScenario,
  hasOffer,
  selectItems,
  selectionTotals,
  statusLabel,
} from './selection.js?v=2'

const $ = (selector) => document.querySelector(selector)
const demo = $('#demo')
const search = $('input[type=search]')
const lang = document.documentElement.lang
const en = lang === 'en'
const text = copy[lang]
const status = en ? englishStatus : statusLabel
const columns = [...document.querySelectorAll('thead th')].map((th) => th.textContent)
const language = $('#language')
const alternate = language.href
const rub = new Intl.NumberFormat(en ? 'en-US' : 'ru-RU')
const money = (amount) => en ? '₽' + rub.format(amount / 100) : rub.format(amount / 100) + ' ₽'
let order
let positions
let filter = 'all'

// The final two scenarios have the same offer. Only payment changes.
function renderOrder(initialFilter = 'all') {
  const scenario = demo.selectedIndex
  const stage = Math.min(scenario, 2)
  const paid = scenario === 3
  positions = translateItems(forScenario(order.items, scenario), lang)
  const { quoted: count, kopecks: amount } = selectionTotals(positions)
  const missing = positions.find((item) => !hasOffer(item))?.clientName
  const pdf = new URL(order.invoice.filename, import.meta.url).href
  $('#total').innerHTML = stage
    ? `${text.summary(count)} <strong>${money(amount)}</strong>
       <a download href="${pdf}">${text.invoiceFile(paid)}</a>`
    : text.wait
  const titles = text.titles(count, order.items.length)
  const payment = text.payment[paid ? 2 : stage ? 1 : 0]
  $('#summary').innerHTML = `
    <section class="progress">
      <ol>${text.stages
        .map(
          (
            name,
            i,
          ) => `<li ${i === stage ? 'aria-current="step"' : ''} class="${i < stage || stage === 2 ? 'done' : ''}">
        <span>${i < stage || stage === 2 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>' : i + 1}</span>${name}</li>`,
        )
        .join('')}</ol>
      <h2>${titles[stage]}</h2><p>${text.notes[scenario]}</p>
      ${stage && missing ? `<button id="review">${stage === 1 ? status.pending : status.unavailable} · ${missing} ↓</button>` : ''}
    </section>
    <aside>
      <div class="line"><span>${stage ? text.invoiceNumber + order.invoice.number : text.paymentLabel}</span><b>${payment}</b></div>
      ${
        stage
          ? `<strong>${money(amount)} <span>${text.count(count)}</span></strong>
        <a download href="${pdf}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>${text.invoice} <span>${text.format}</span></a>
        <small>${text.notices[Number(paid)]}</small>`
          : `<p>${text.noInvoice}</p>`
      }
    </aside>`
  const labels = {
    all: text.filters.all,
    matched: text.filters.matched,
    pending: stage === 2 ? text.filters.unavailable : text.filters.pending,
  }
  $('#filters').innerHTML = Object.entries(labels)
    .map(
      ([key, label]) =>
        `<button data-key="${key}">${label} <span>${key === 'all' ? order.items.length : key === 'matched' ? count : order.items.length - count}</span></button>`,
    )
    .join('')
  if ($('#review'))
    $('#review').onclick = () => {
      search.value = ''
      filter = 'pending'
      renderRows()
      $('[data-key=pending]').focus({ preventScroll: true })
      $('#goods').scrollIntoView()
    }
  reset(initialFilter)
}

function row(item) {
  const ready = hasOffer(item)
  const pending = status[item.status]
  return `<tr>
    <td><div class="product">${drawing(item.id)}<span>${item.clientName}</span></div></td>
    <td>${
      ready
        ? `<span class="mobile">${columns[1]}</span>${item.supplierName}<small>${item.supplierSku}</small>`
        : `<b class="pending">${pending}</b><small>${demo.selectedIndex ? text.excluded : text.noPrice}</small>`
    }</td>
    <td><span class="mobile">${columns[2]}</span>${item.quantity} ${item.unit}</td>
    <td><span class="mobile">${columns[3]}</span>${ready ? money(item.unitPriceKopecks) : '—'}</td>
    <td><span class="mobile">${columns[4]}</span>${ready ? money(item.lineTotalKopecks) : '—'}</td>
    <td><span class="mobile">${columns[5]}</span>${ready && item.shippingEta ? item.shippingEta.replace(text.etaSuffix, '').replace('-', '–') : '—'}</td>
  </tr>`
}

function updateSheet(count, totals) {
  $('#print-sheet').disabled = count === 0
  $('#sheet-order').textContent = text.request + order.number
  $('#sheet-stage').textContent = demo.selectedOptions[0].textContent
  $('#sheet-items').textContent = count + (en ? ' of ' : ' из ') + order.items.length
  $('#sheet-quoted').textContent = totals.quoted
  $('#sheet-unquoted').textContent = totals.unquoted
  $('#sheet-sum').textContent = totals.kopecks === null ? '—' : money(totals.kopecks)
  $('#sheet-empty').hidden = count !== 0
}

function renderRows() {
  language.href = linkForView(alternate, demo.selectedIndex, filter)
  const query = search.value.trim()
  const items = selectItems(positions, filter, query)
  document
    .querySelectorAll('[data-key]')
    .forEach((button) =>
      button.setAttribute('aria-pressed', button.dataset.key === filter),
    )
  $('tbody').innerHTML = items.map(row).join('')
  $('#results').hidden = filter === 'all' && !query
  const totals = selectionTotals(items)
  updateSheet(items.length, totals)
  const subtotal = totals.kopecks !== null
    ? ' · ' + text.subtotal + ' ' + money(totals.kopecks)
    : ' · ' + text.noSubtotal
  $('#feedback').textContent = items.length
    ? text.shown(items.length, order.items.length) + subtotal
    : text.empty
  $('table').hidden = !items.length
  const download = $('#export')
  download.disabled = !items.length
  download.title = items.length
    ? text.save + ' · ' + items.length
    : text.noRows
  download.onclick = () => {
    const blob = new Blob([positionsCsv(items, lang)], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `order-${order.number}-${items.length}.csv`
    link.click()
    // Let the browser start reading the URL before releasing it.
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  $('footer').hidden = !$('#results').hidden
  $('#shown').textContent = text.total + ' · ' + order.items.length
}

function reset(initialFilter = 'all') {
  search.value = ''
  filter = initialFilter
  renderRows()
}

function restoreView() {
  const view = viewFromHash(location.hash)
  demo.selectedIndex = view.scenario
  renderOrder(view.filter)
}

function openDialog(dialog, trigger) {
  // WebKit can leave focus on the page after a pointer click. Give the
  // native dialog a return target before it remembers the active element.
  trigger.focus({ preventScroll: true })
  dialog.showModal()
}

function openShare(event) {
  const dialog = $('#share-dialog')
  const link = $('#example-link')
  const message = $('#copy-result')
  const choice = demo.selectedOptions[0].textContent
  const label = $('[aria-pressed=true][data-key]').firstChild.textContent.trim()
  $('#share-choice').textContent = choice + ' · ' + label
  link.href = link.textContent = linkForView(location.href, demo.selectedIndex, filter)
  message.textContent = ''
  $('#copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(link.href)
      message.textContent = text.copied
    } catch {
      const range = document.createRange()
      range.selectNodeContents(link)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      message.textContent = text.manual
    }
  }
  openDialog(dialog, event.currentTarget)
}

async function start() {
  const response = await fetch(new URL('./order.json', import.meta.url))
  if (!response.ok) throw Error(response.status)
  order = await response.json()
  $('h1').textContent = text.request + order.number
  document.title = $('h1').textContent + ' · ' + text.brand
  const { name, inn, kpp, address, email } = order.payer
  // Preserve the invoice's fictional legal name and address in both views.
  $('#company span').textContent = name
  $('#company span').lang = 'ru'
  const details = $('dl')
  for (const [i, value] of [name, inn, kpp, address, email].entries()) {
    const term = document.createElement('dt')
    term.textContent = text.company[i]
    const entry = document.createElement('dd')
    entry.textContent = value
    if (i === 0 || i === 3) entry.lang = 'ru'
    details.append(term, entry)
  }
  $('#company').onclick = (event) =>
    openDialog($('dialog[aria-labelledby=payer]'), event.currentTarget)
  $('#filters').onclick = (event) => {
    const button = event.target.closest('button')
    if (!button) return
    filter = button.dataset.key
    renderRows()
  }
  demo.onchange = () => renderOrder()
  search.oninput = renderRows
  $('#reset').onclick = () => {
    reset()
    $('[data-key=all]').focus()
  }
  $('#print-sheet').onclick = () => window.print()
  $('#share').onclick = openShare
  window.addEventListener('hashchange', restoreView)
  restoreView()
  $('#share').disabled = $('#company').disabled = demo.disabled = $('#goods').hidden = false
}

start().catch((error) => {
  console.error(error)
  $('#summary').innerHTML =
    `<p>${text.loadError} <a href="./">${text.retry}</a></p>`
})
