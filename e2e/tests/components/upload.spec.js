import { test, expect, authStateOf } from '../../support/test.js';
import { signIn } from '../../support/actors.js';
import { panelContent } from '../../support/components.js';
import { saveDocumentChanges } from '../../support/documents.js';
import { createHomeworkRoom, inputSection } from '../../support/homework.js';
import { CHARTS_HYDRATION_ERRORS } from '../../support/known-errors.js';
import { mediaFile } from '../../support/media.js';
import { findStoredContent, openPluginEditor } from '../../support/plugins.js';
import { docUrl } from '../../support/urls.js';

// Behavior of file uploads that must stay the same when the component library changes (D-054): a button opens
// the browser's file chooser, chosen files are listed and can be removed again.

test.describe('Upload', () => {
  // The homework document contains the charts plugin, which reports hydration errors (see known-errors.js).
  test.use({ allowedErrors: CHARTS_HYDRATION_ERRORS });

  test('a file is chosen through the file chooser, listed and removed', async ({ page }) => {
    const {
      members: [member],
      doc
    } = await createHomeworkRoom();
    await signIn(page, member);
    await page.goto(docUrl(doc));

    const section = inputSection(page, 'Upload your analysis');
    const fileChooserPromise = page.waitForEvent('filechooser');
    await section.getByRole('button', { name: /Browse/ }).click();
    await (await fileChooserPromise).setFiles(mediaFile('e2e-document.pdf'));
    const listedFile = section.getByText('e2e-document.pdf');
    await expect(listedFile).toBeVisible();

    await section.getByRole('button', { name: /delete|remove/i }).click();
    await expect(listedFile).toHaveCount(0);
  });
});

test.describe('Upload in an editor', () => {
  test.use({ storageState: authStateOf('editor') });

  test('a file chosen through an upload button is read into the content', async ({ page }) => {
    const { doc, section } = await openPluginEditor(page, 'musikisum/educandu-plugin-embedded-html');
    const fileChooserPromise = page.waitForEvent('filechooser');
    // The button's name may start with the name of its icon.
    await section.getByRole('button', { name: /^(upload )?HTML$/ }).click();
    await (await fileChooserPromise).setFiles({
      name: 'e2e-upload.html',
      mimeType: 'text/html',
      buffer: Buffer.from('<html><body><p id="e2e-uploaded">E2E uploaded HTML</p></body></html>')
    });
    // The file is read asynchronously; the source code panel shows it once it is in the content.
    const sourceHeader = section.getByRole('button', { name: /View \/ edit source code/ });
    await sourceHeader.click();
    await expect((await panelContent(sourceHeader)).getByRole('textbox').first()).toHaveValue(/E2E uploaded HTML/);
    await saveDocumentChanges(page);

    expect((await findStoredContent(doc._id)).html).toContain('E2E uploaded HTML');
  });
});
