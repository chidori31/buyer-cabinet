// English labels for the fictional sample. Quantities, prices and availability
// always come from the same order, after the scenario has hidden unknown offers.
const names = {
  1: ['uPVC sewer pipe SN4 DN110, 3 m', 'Sinikon PVC pipe DN110×3.2 SN4, 3000 mm'],
  2: ['uPVC pipe SN4 DN110, 2 m', 'Outdoor PVC sewer pipe DN110 SN4, 2000 mm'],
  3: ['DN110 elbow 45°', 'Outdoor PVC sewer elbow DN110, 45°'],
  4: ['DN110 elbow 87°', 'Outdoor PVC sewer elbow DN110, 87°'],
  5: ['DN110 tee 45°', 'Outdoor PVC sewer tee DN110, 45°'],
  6: ['DN110 coupling', 'Outdoor PVC sewer coupling DN110'],
  7: ['DN110 end cap', 'Outdoor PVC sewer end cap DN110'],
  8: ['DN160 pipe, 3 m', 'Outdoor PVC sewer pipe DN160 SN4, 3000 mm'],
  9: ['DN110 check valve', 'Sewer check valve DN110'],
  10: ['DN160/110 tee 45°'],
}

export function translateItems(items, language) {
  if (language !== 'en') return items
  return items.map((item) => {
    const [request, offer] = names[item.id] ?? []
    const row = {
      ...item,
      clientName: request ?? item.clientName,
      unit: item.unit === 'шт.' ? 'pcs' : item.unit,
    }
    if (item.status === 'matched') {
      row.supplierName = offer ?? item.supplierName
      row.shippingEta = item.shippingEta?.replace(
        / рабочих (?:дня|дней) после оплаты$/,
        ' business days after payment',
      )
    }
    return row
  })
}

export const englishStatus = {
  matched: 'Quoted',
  pending: 'Pending',
  unavailable: 'Unavailable',
}

export const copy = {
  en: {
    brand: 'Sechenie',
    request: 'Request #',
    stages: ['Received', 'Sourcing', 'Quote ready'],
    summary: (count) => `Invoice total for ${count} items`,
    invoice: 'Download invoice',
    invoiceFile: (paid) => paid ? 'Original invoice (PDF, RU)' : 'Download invoice (PDF, RU)',
    wait: 'The total will appear once we have prices.',
    titles: (count, total) => [
      'We received your request',
      `Prices confirmed for ${count} of ${total} items`,
      `Your quote for ${count} items is ready`,
    ],
    notes: [
      'We’ll check availability and prices with suppliers. No action is needed.',
      'We’re still checking one item. If we find it, we’ll update the invoice and total.',
      'One item is unavailable. Check the other items before paying. This demo takes no payments.',
      'We’re preparing the paid items for dispatch. Each item has its own shipping estimate.',
    ],
    payment: ['No invoice', 'Unpaid', 'Paid'],
    invoiceNumber: 'Invoice ',
    paymentLabel: 'Payment',
    count: (count) => `for ${count} items`,
    format: 'PDF · RU',
    notices: ['Sample invoice in Russian. Do not pay.', 'The Russian PDF shows the original invoice. No further payment is due.'],
    noInvoice: 'The PDF will appear once the suppliers confirm prices.',
    filters: { all: 'All', matched: 'Quoted', pending: 'Pending', unavailable: 'Unavailable' },
    excluded: 'Excluded from total',
    noPrice: 'Price pending',
    etaSuffix: ' after payment',
    subtotal: 'Quoted subtotal',
    noSubtotal: 'No priced items',
    shown: (n, total) => `Showing ${n} of ${total}`,
    empty: 'No matching items.',
    save: 'Download CSV for visible items',
    noRows: 'No items to export',
    total: 'Total items',
    copied: 'Link copied',
    manual: 'Copy the selected link manually.',
    company: ['Buyer', 'Tax ID (INN)', 'Registration code (KPP)', 'Address', 'Email'],
    loadError: 'Could not load the request.',
    retry: 'Try again',
  },
  ru: {
    brand: 'Сечение',
    request: 'Заявка № ',
    stages: ['Заявка принята', 'Подбор товаров', 'Предложение готово'],
    summary: (count) => `Итого по счёту за ${count} позиций`,
    invoice: 'Скачать счёт',
    invoiceFile: (paid) => paid ? 'Скачать исходный счёт (PDF)' : 'Скачать счёт (PDF)',
    wait: 'Сумму рассчитаем после подбора',
    titles: (count, total) => [
      'Получили вашу заявку',
      `Подобрали ${count} из ${total} позиций`,
      `Предложение по ${count} позициям готово`,
    ],
    notes: [
      'Проверим наличие и цены у поставщиков. От вас пока ничего не требуется.',
      'Уточняем наличие ещё одного товара. Если найдём его, обновим сумму и счёт. Пока ничего делать не нужно.',
      'Один товар недоступен. Проверьте остальные позиции перед оплатой. В демо платить не нужно.',
      'Готовим оплаченные товары к отгрузке. Сроки указаны у каждой позиции. От вас ничего не требуется.',
    ],
    payment: ['Счёт не выставлен', 'Не оплачено', 'Оплачено'],
    invoiceNumber: 'Счёт № ',
    paymentLabel: 'Оплата',
    count: (count) => `за ${count} позиций`,
    format: 'PDF',
    notices: ['Учебный счёт. Не для оплаты.', 'В учебном PDF указан статус на дату выставления. Повторно платить не нужно.'],
    noInvoice: 'Здесь появится PDF, когда поставщики подтвердят цены.',
    filters: { all: 'Все', matched: 'Подобраны', pending: 'Ждут подбора', unavailable: 'Нет в наличии' },
    excluded: 'В сумму не входит',
    noPrice: 'Цена ещё не известна',
    etaSuffix: ' после оплаты',
    subtotal: 'Сумма по подобранным',
    noSubtotal: 'Нет позиций с ценой',
    shown: (n, total) => `Показано ${n} из ${total}`,
    empty: 'Нет подходящих позиций.',
    save: 'Скачать видимые позиции в CSV',
    noRows: 'Нет позиций для выгрузки',
    total: 'Всего позиций',
    copied: 'Ссылка скопирована',
    manual: 'Скопируйте выделенную ссылку вручную.',
    company: ['Покупатель', 'ИНН', 'КПП', 'Адрес', 'Почта'],
    loadError: 'Не удалось загрузить заявку.',
    retry: 'Повторить',
  },
}
