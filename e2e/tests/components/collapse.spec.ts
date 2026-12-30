import { test, expect, authStateOf } from '../../support/test.ts';
import { panelContent } from '../../support/components.ts';
import { adminUrl } from '../../support/urls.ts';

// Behavior of collapsible panels that must stay the same when the component library changes (D-054).

test.use({ storageState: authStateOf('admin') });

test.describe('Collapse', () => {
  test('a panel header opens with the keyboard and closes with the pointer', async ({ page }) => {
    await page.goto(adminUrl('settings'));
    const header = page.getByRole('button', { name: /Global: Announcement/ });
    await expect(header).toHaveAttribute('aria-expanded', 'false');

    await header.focus();
    await page.keyboard.press('Enter');
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    const content = await panelContent(header);
    await expect(content.getByRole('textbox').first()).toBeVisible();

    await header.click();
    await expect(header).toHaveAttribute('aria-expanded', 'false');
    await expect(content.getByRole('textbox').first()).toBeHidden();
  });

  test('a panel shows its content again when it is opened a second time', async ({ page }) => {
    await page.goto(adminUrl('settings'));
    const header = page.getByRole('button', { name: /Global: Announcement/ });
    await header.click();
    const content = await panelContent(header);
    const field = content.getByRole('textbox').first();
    await expect(field).toBeVisible();

    await header.click();
    await expect(field).toBeHidden();

    await header.click();
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => content.evaluate(element => element.getAnimations().length)).toBe(0);
    await expect(field).toBeVisible();
  });

  test('a closing panel does not show its content again at the end', async ({ page }) => {
    await page.goto(adminUrl('settings'));
    const header = page.getByRole('button', { name: /Global: Announcement/ });
    await header.click();
    const content = await panelContent(header);
    await expect(content.getByRole('textbox').first()).toBeVisible();
    await expect.poll(() => content.evaluate(element => element.getAnimations().length)).toBe(0);

    // Every frame until the panel is hidden: once its animation is over, it must not be open for a frame (Phase 5a
    // fixes; the hidden attribute came one render later)
    const openFramesAfterAnimation = await content.evaluate(
      (element: HTMLElement) =>
        new Promise(resolve => {
          const frames: number[] = [];
          let wasAnimated = false;
          const check = () => {
            const isAnimated = element.getAnimations().length > 0;
            wasAnimated ||= isAnimated;
            if (wasAnimated && !isAnimated && !element.hidden && element.offsetHeight > 0) {
              frames.push(element.offsetHeight);
            }
            if (element.hidden || frames.length > 10) {
              resolve(frames);
            } else {
              requestAnimationFrame(check);
            }
          };
          document.querySelector<HTMLElement>(`[aria-controls="${element.id}"]`)!.click();
          requestAnimationFrame(check);
        })
    );
    expect(openFramesAfterAnimation).toEqual([]);
  });
});
