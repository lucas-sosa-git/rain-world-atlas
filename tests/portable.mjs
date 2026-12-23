import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ offline: true })
  page.on('pageerror', console.error)
  page.setDefaultTimeout(5500)
  await page.goto(new URL('../Rain World - Atlas.html', import.meta.url).href)
  await page.locator('div.pin').waitFor()
  await page.getByRole('button', { name: 'Configurar karma' }).click()
  await page.getByRole('button', { name: 'Karma 4', exact: true }).click()
  assert.equal(
    await page.locator('.levels img').evaluateAll((imgs) => imgs.filter((i) => i.naturalWidth > 0).length),
    10,
  )
  await page.getByRole('dialog').getByText('Listo').click()
  await page.locator('.regionName').first().click()
  await page.getByRole('button', { name: 'Estoy aquí' }).click()
  await page.mouse.click(680, 480)
  await page.reload()
  await page.locator('div.pin').waitFor()
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('rain-world-atlas-v1/pin/white'))))
  assert.equal(await page.locator('.current').textContent(), '4')
  await page.locator('.sideFoot button').click()
  await page.locator('.empty').waitFor({ state: 'hidden' })
  assert.ok(await page.locator('.original').isVisible())
  console.log('PASS offline standalone HTML, original PNG and marker persistence')
} finally {
  await browser.close()
}
