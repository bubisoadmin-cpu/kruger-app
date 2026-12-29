// On the web, the browser's own print window makes the PDF ("Save as PDF").
export async function printAlbum(html: string, _title: string) {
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
