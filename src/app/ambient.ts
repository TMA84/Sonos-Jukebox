/**
 * Draws a cover onto a tiny canvas. Stretched by CSS, the few pixels become a soft colour
 * backdrop, which is far cheaper on a Raspberry Pi than a blur filter.
 */
export function paintAmbient(canvas: HTMLCanvasElement, cover: HTMLImageElement) {
  const context = canvas.getContext('2d');
  context.imageSmoothingQuality = 'high';
  context.drawImage(cover, 0, 0, canvas.width, canvas.height);
}
