import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const urls = [
  '/',
  '/biography',
  '/biography/10x',
  '/blog',
  '/blog/tags/javascript',
  '/blog/2026-10-25-my-own-incident-db',
  '/live',
]

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`Accessibility tests (${colorScheme})`, () => {
    test.use({ colorScheme })

    for (const url of urls) {
      test(`should not have accessibility violations on ${url}`, async ({
        page,
      }) => {
        await page.goto(url)

        const accessibilityScanResults = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()

        expect(accessibilityScanResults.violations).toEqual([])
      })
    }

    test('should not have accessibility violations on the tag filter of /blog', async ({
      page,
    }) => {
      await page.goto('/blog')
      await page.getByRole('button', { name: 'タグで絞り込む' }).click()
      await expect(page.getByRole('navigation', { name: 'タグ' })).toBeVisible()

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()

      expect(accessibilityScanResults.violations).toEqual([])
    })

    test('should not have accessibility violations on the list view of /live', async ({
      page,
    }) => {
      await page.goto('/live')
      await page.getByRole('button', { name: 'リストで表示' }).click()
      await expect(page.locator('html')).toHaveAttribute('data-view', 'list')

      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()

      expect(accessibilityScanResults.violations).toEqual([])
    })
  })
}
