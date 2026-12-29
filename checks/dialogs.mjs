import assert from 'node:assert/strict'

// Pass a Playwright Page and the URL of the locally served repository root.
// Use real pointer clicks. Keyboard activation alone misses WebKit's focus loss.
export async function checkDialogs(page, root = 'http://127.0.0.1:8000/') {
  for (const language of ['', 'en/']) {
    await page.goto(new URL(language + '#picking/pending', root).href)
    await page.locator('#demo:enabled').waitFor()
    for (const width of [320, 1366]) {
      await page.setViewportSize({ width, height: 780 })
      for (const id of ['company', 'share']) {
        const button = page.locator('#' + id)
        for (const open of ['click', 'Enter']) {
          for (const close of ['click', 'Escape']) {
            await page.locator('#demo').focus()
            if (open === 'click') await button.click()
            else await button.press('Enter')

            const modal = page.locator('dialog[open]')
            await modal.waitFor()
            assert.ok(await modal.evaluate((el) => el.contains(document.activeElement)))
            if (close === 'click') await modal.locator('form button').click()
            else await page.keyboard.press('Escape')

            await modal.waitFor({ state: 'detached' })
            assert.equal(
              await page.evaluate(() => document.activeElement?.id),
              id,
              [language || 'ru', width, id, open, close].join(' '),
            )
          }
        }
      }
    }
  }
}
