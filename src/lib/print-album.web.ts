// On the web, the browser's own print window makes the PDF ("Save as PDF").
import { claudeDownloads, inClaude } from '@/lib/disk.web';
import { makePdf } from '@/lib/make-pdf.web';

// Inside Claude there is no print window, so the PDF is made here and saved as a file.
async function saveInClaude(html: string, title: string) {
  const downloads = await claudeDownloads();
  if (!downloads) throw new Error('Files can’t be saved here');
  const data = await makePdf(html);
  try {
    await downloads.save({ filename: `${title.replace(/[^\p{L}\p{N} -]/gu, '').trim() || 'Album'}.pdf`, data });
  } catch (error) {
    // Saying "no" to saving isn't a problem.
    if ((error as { code?: string }).code !== 'declined') throw error;
  }
}

export async function printAlbum(html: string, title: string) {
  if (inClaude()) return saveInClaude(html, title);
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;visibility:hidden';
  frame.srcdoc = html;
  await new Promise((resolve) => {
    frame.onload = resolve;
    document.body.append(frame);
  });
  const page = frame.contentWindow!;
  await Promise.all([...page.document.images].map((image) => image.decode().catch(() => {})));
  page.focus();
  page.print();
  setTimeout(() => frame.remove(), 60000);
}
