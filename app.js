import { drawing } from './parts.js'
import { positionsCsv } from './csv.js?v=1'
import { linkForView, viewFromHash } from './share.js?v=1'
import {
  amountKopecks,
  forScenario,
  hasOffer,
  selectItems,
  statusLabel,
} from './selection.js?v=1'

const $ = (selector) => document.querySelector(selector)
const demo = $('#demo')
const search = $('input[type=search]')
const rub = new Intl.NumberFormat('ru-RU', { minimumIntegerDigits: 1 })
const money = (amount) => rub.format(amount / 100) + ' ₽'
const stages = ['Заявка принята', 'Подбор товаров', 'Предложение готово']
let order
let positions
let filter = 'all'

// The final two scenarios have the same offer. Only payment changes.
function renderOrder(initialFilter = 'all') {
  const scenario = demo.selectedIndex
  const stage = Math.min(scenario, 2)
  const paid = scenario === 3
  positions = forScenario(order.items, scenario)
  const priced = positions.filter(hasOffer)
  const count = priced.length
  const amount = amountKopecks(priced)
  const missing = positions.find((item) => !hasOffer(item))?.clientName
  $('#total').innerHTML = stage
    ? `Итого по счёту за ${count} позиций <strong>${money(amount)}</strong>
       <a download href="./${order.invoice.filename}">${paid ? 'Скачать исходный счёт (PDF)' : 'Скачать счёт (PDF)'}</a>`
    : 'Сумму рассчитаем после подбора'
  const titles = [
    'Получили вашу заявку',
    'Подобрали ' + count + ' из ' + order.items.length + ' позиций',
    `Предложение по ${count} позициям готово`,
  ]
  const notes = [
    'Проверим наличие и цены у поставщиков. От вас пока ничего не требуется.',
    'Уточняем наличие ещё одного товара. Если найдём его, обновим сумму и счёт. Пока ничего делать не нужно.',
    paid
      ? 'Готовим оплаченные товары к отгрузке. Сроки указаны у каждой позиции. От вас ничего не требуется.'
      : 'Один товар недоступен. Проверьте остальные позиции перед оплатой. В демо платить не нужно.',
  ]
  const payment = paid
    ? 'Оплачено'
    : stage
      ? 'Не оплачено'
      : 'Счёт не выставлен'
  $('#summary').innerHTML = `
    <section class="progress">
      <ol>${stages
        .map(
          (
            name,
            i,
          ) => `<li ${i === stage ? 'aria-current="step"' : ''} class="${i < stage || stage === 2 ? 'done' : ''}">
        <span>${i < stage || stage === 2 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>' : i + 1}</span>${name}</li>`,
        )
        .join('')}</ol>
      <h2>${titles[stage]}</h2><p>${notes[stage]}</p>
      ${stage && missing ? `<button id="review">${stage === 1 ? 'Ждёт подбора' : 'Нет в наличии'} · ${missing} ↓</button>` : ''}
    </section>
    <aside>
      <div class="line"><span>${stage ? 'Счёт № ' + order.invoice.number : 'Оплата'}</span><b>${payment}</b></div>
      ${
        stage
          ? `<strong>${money(amount)} <span>за ${count} позиций</span></strong>
        <a download href="./${order.invoice.filename}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>Скачать счёт <span>PDF</span></a>
        <small>${paid ? 'В учебном PDF указан статус на дату выставления. Повторно платить не нужно.' : 'Учебный счёт. Не для оплаты.'}</small>`
          : '<p>Здесь появится PDF, когда поставщики подтвердят цены.</p>'
      }
    </aside>`
  const labels = {
    all: 'Все',
    matched: 'Подобраны',
    pending: stage === 2 ? 'Нет в наличии' : 'Ждут подбора',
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
  const pending = statusLabel[item.status]
  return `<tr>
    <td><div class="product">${drawing(item.id)}<span>${item.clientName}</span></div></td>
    <td>${
      ready
        ? `<span class="mobile">Предложение поставщика</span>${item.supplierName}<small>${item.supplierSku}</small>`
        : `<b class="pending">${pending}</b><small>${demo.selectedIndex ? 'В сумму не входит' : 'Цена ещё не известна'}</small>`
    }</td>
    <td><span class="mobile">Кол-во</span>${item.quantity} ${item.unit}</td>
    <td><span class="mobile">Цена за ед.</span>${ready ? money(item.unitPriceKopecks) : '—'}</td>
    <td><span class="mobile">Сумма</span>${ready ? money(item.lineTotalKopecks) : '—'}</td>
    <td><span class="mobile">Отгрузка после оплаты</span>${ready && item.shippingEta ? item.shippingEta.replace(' после оплаты', '').replace('-', '–') : '—'}</td>
  </tr>`
}

function renderRows() {
  const query = search.value.trim()
  const items = selectItems(positions, filter, query)
  document
    .querySelectorAll('[data-key]')
    .forEach((button) =>
      button.setAttribute('aria-pressed', button.dataset.key === filter),
    )
  $('tbody').innerHTML = items.map(row).join('')
  $('#results').hidden = filter === 'all' && !query
  const subtotal = items.some(hasOffer)
    ? ' · Сумма по подобранным ' + money(amountKopecks(items))
    : ' · Нет позиций с ценой'
  $('#feedback').textContent = items.length
    ? `Показано ${items.length} из ${order.items.length}${subtotal}`
    : 'Нет подходящих позиций.'
  $('table').hidden = !items.length
  const download = $('#export')
  download.disabled = !items.length
  download.title = items.length
    ? 'Скачать видимые позиции в CSV · ' + items.length
    : 'Нет позиций для выгрузки'
  download.onclick = () => {
    const blob = new Blob([positionsCsv(items)], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `order-${order.number}-${items.length}.csv`
    link.click()
    // Let the browser start reading the URL before releasing it.
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  $('footer').hidden = !$('#results').hidden
  $('#shown').textContent = 'Всего позиций · ' + order.items.length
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

function openShare() {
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
      message.textContent = 'Ссылка скопирована'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(link)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      message.textContent = 'Скопируйте выделенную ссылку вручную.'
    }
  }
  dialog.showModal()
}

async function start() {
  const response = await fetch('./order.json')
  if (!response.ok) throw Error(response.status)
  order = await response.json()
  $('h1').textContent = 'Заявка № ' + order.number
  document.title = $('h1').textContent + ' · Сечение'
  const { name, inn, kpp, address, email } = order.payer
  $('#company span').textContent = name
  $('dl').innerHTML = Object.entries({
    Покупатель: name,
    ИНН: inn,
    КПП: kpp,
    Адрес: address,
    Почта: email,
  })
    .map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`)
    .join('')
  $('#company').onclick = () => $('dialog[aria-labelledby=payer]').showModal()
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
  $('#share').onclick = openShare
  window.addEventListener('hashchange', restoreView)
  restoreView()
  $('#share').disabled = $('#company').disabled = demo.disabled = $('#goods').hidden = false
}

start().catch((error) => {
  console.error(error)
  $('#summary').innerHTML =
    '<p>Не удалось загрузить заявку. <a href="./">Повторить</a></p>'
})
