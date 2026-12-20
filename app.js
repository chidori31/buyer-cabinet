import { drawing } from './parts.js'

const $ = (selector) => document.querySelector(selector)
const demo = $('#demo')
const search = $('input')
const rub = new Intl.NumberFormat('ru-RU', { minimumIntegerDigits: 1 })
const money = (amount) => rub.format(amount / 100) + ' ₽'
const stages = ['Заявка принята', 'Подбор товаров', 'Предложение готово']
let order
let filter = 'all'

// The final two scenarios have the same offer. Only payment changes.
function renderOrder() {
  const scenario = demo.selectedIndex
  const stage = Math.min(scenario, 2)
  const paid = scenario === 3
  const count = order.items.filter(matched).length
  const amount = order.items.reduce(
    (sum, item) => sum + (matched(item) ? item.lineTotalKopecks : 0),
    0,
  )
  const titles = [
    'Получили вашу заявку',
    'Подобрали ' + count + ' из ' + order.items.length + ' позиций',
    'Предложение по 9 позициям готово',
  ]
  const notes = [
    'Проверим наличие и цены у поставщиков. От вас пока ничего не требуется.',
    'В счёте только 9 позиций. Если найдём тройник DN160/110 45°, сумма изменится. Пока ничего делать не нужно.',
    paid
      ? 'Не нашли тройник DN160/110 45°. Остальные товары готовим к отгрузке. Оплата получена.'
      : 'Тройник DN160/110 45° недоступен. Проверьте остальные позиции перед оплатой. В демо платить не нужно.',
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
    </section>
    <aside>
      <div class="line"><span>${stage ? 'Счёт № ' + order.invoice.number : 'Оплата'}</span><b>${payment}</b></div>
      ${
        stage
          ? `<strong>${money(amount)}</strong>
        <a download href="./${order.invoice.filename}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>Скачать счёт <span>PDF</span></a>
        <small>Учебный счёт. Не для оплаты.</small>`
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
  reset()
}

function matched(item) {
  return demo.selectedIndex > 0 && item.status === 'matched'
}

function row(item) {
  const ready = matched(item)
  const pending = demo.selectedIndex >= 2 ? 'Нет в наличии' : 'Ждёт подбора'
  return `<tr>
    <td><div class="product">${drawing(item.id)}<span>${item.clientName}</span></div></td>
    <td>${
      ready
        ? `<span class="mobile">Поставщик</span>${item.supplierName}<small>${item.supplierSku}</small>`
        : `<b class="pending">${pending}</b><small>В сумму не входит</small>`
    }</td>
    <td><span class="mobile">Кол-во</span>${item.quantity} ${item.unit}</td>
    <td><span class="mobile">Цена за ед.</span>${ready ? money(item.unitPriceKopecks) : '—'}</td>
    <td><span class="mobile">Сумма</span>${ready ? money(item.lineTotalKopecks) : '—'}</td>
    <td><span class="mobile">Отгрузка после оплаты</span>${ready && item.shippingEta ? item.shippingEta.replace(' после оплаты', '').replace('-', '–') : '—'}</td>
  </tr>`
}

function renderRows() {
  const query = search.value.trim().toLowerCase()
  const items = order.items.filter((item) => {
    const status = matched(item) ? 'matched' : 'pending'
    const fields = [item.clientName]
    if (matched(item)) fields.push(item.supplierName, item.supplierSku)
    return (
      (filter === 'all' || filter === status) &&
      fields.join(' ').toLowerCase().includes(query)
    )
  })
  document
    .querySelectorAll('[data-key]')
    .forEach((button) =>
      button.setAttribute('aria-pressed', button.dataset.key === filter),
    )
  $('tbody').innerHTML = items.map(row).join('')
  $('#empty').hidden = Boolean(items.length)
  $('footer').textContent =
    'Показано ' + items.length + ' из ' + order.items.length
}

function reset() {
  search.value = ''
  filter = 'all'
  renderRows()
}

async function start() {
  const response = await fetch('./order.json')
  if (!response.ok) throw Error(response.status)
  order = await response.json()
  const { name, inn, kpp, address, email } = order.payer
  $('#company span').textContent = name
  $('#company').setAttribute('aria-label', name + ', реквизиты плательщика')
  $('dl').innerHTML = Object.entries({
    Покупатель: name,
    ИНН: inn,
    КПП: kpp,
    Адрес: address,
    Почта: email,
  })
    .map(([key, value]) => `<dt>${key}</dt><dd>${value}</dd>`)
    .join('')
  $('#company').onclick = () => $('dialog').showModal()
  $('#filters').onclick = (event) => {
    const button = event.target.closest('button')
    if (!button) return
    filter = button.dataset.key
    renderRows()
  }
  demo.onchange = renderOrder
  search.oninput = renderRows
  $('#reset').onclick = () => {
    reset()
    search.focus()
  }
  demo.selectedIndex = 1
  renderOrder()
  $('#company').disabled = demo.disabled = $('#goods').hidden = false
}

start().catch((error) => {
  console.error(error)
  $('#summary').innerHTML =
    '<p>Не удалось загрузить заявку. <a href="./">Повторить</a></p>'
})
