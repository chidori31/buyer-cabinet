import assert from 'node:assert/strict'

// Use a fresh local Playwright Page. No print dialogs or real printers are used.
export async function checkPrint(page, root = 'http://127.0.0.1:8000/') {
  await page.addInitScript(() => {
    window.printCalls = 0
    window.print = () => { window.printCalls++ }
  })

  const print = page.locator('#print-sheet')
  const search = page.locator('input[type=search]')
  const wait = page.locator('#demo:enabled')
  const lines = page.locator('tbody tr')
  const stats = page.locator('.sheet-stats strong')
  for (const language of ['', 'en/']) {
    await page.goto(new URL(language, root).href)
    await wait.waitFor()
    await search.fill(language ? 'tee' : 'тройник')
    assert.equal(await lines.count(), 2)
    assert.equal(await stats.first().isVisible(), false)
    await print.click()
    await print.press('Enter')
    assert.equal(await page.evaluate(() => window.printCalls), 2)

    // Ctrl+P with the payer dialog open should produce the same sheet.
    await page.locator('#company').click()
    await page.emulateMedia({ media: 'print' })
    assert.deepEqual(await stats.allInnerTexts(), language
      ? ['2 of 10', '1', '1', '₽5,880']
      : ['2 из 10', '1', '1', '5 880 ₽'])
    assert.equal(await page.locator('dialog:visible, button:visible, input:visible, #summary:visible').count(), 0)
    assert.equal(await page.locator('tbody tr:visible').count(), 2)
    assert.ok(!(await page.locator('body').innerText()).includes('DEMO-009'))
    await page.emulateMedia({ media: 'screen' })
    await page.keyboard.press('Escape')

    await search.fill('160/110')
    await page.emulateMedia({ media: 'print' })
    assert.equal(await stats.last().innerText(), '—')
    assert.equal(await page.locator('tbody tr:visible').count(), 1)
    await page.emulateMedia({ media: 'screen' })
    await search.fill('no results')
    assert.equal(await print.isDisabled(), true)
    await page.emulateMedia({ media: 'print' })
    assert.equal(await page.locator('#sheet-empty').isVisible(), true)
    assert.ok(!(await page.locator('body').innerText()).includes('no results'))
    await page.emulateMedia({ media: 'screen' })
  }
}
