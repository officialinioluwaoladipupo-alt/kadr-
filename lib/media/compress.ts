/** Client compression. Makes three renditions from one photo. */

export interface Compressed {
  thumb: Blob;
  standard: Blob;
  zoom: Blob;
  /** A small data URL for the draft preview. */
  preview: string;
  width: number;
  height: number;
  reduced: boolean;
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(
              new Error("This browser cannot prepare the image. Try another browser."),
            ),
      "image/webp",
      quality,
    );
  });
}

function lowMemory(): boolean {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return typeof memory === "number" && memory <= 3;
}

async function render(
  bitmap: ImageBitmap,
  maxEdge: number,
  quality: number,
): Promise<{ blob: Blob; canvas: HTMLCanvasElement; width: number; height: number }> {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available.");
  // A white base keeps transparency from turning black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  return { blob: await encode(canvas, quality), canvas, width, height };
}

export async function compressImage(file: File): Promise<Compressed> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bitmap = await createImageBitmap(file);
  }

  try {
    const small = await render(bitmap, 400, 0.72);
    const medium = await render(bitmap, 1200, 0.78);
    const reduced = lowMemory();
    const large = await render(bitmap, reduced ? 1600 : 2400, 0.82);

    return {
      thumb: small.blob,
      standard: medium.blob,
      zoom: large.blob,
      preview: small.canvas.toDataURL("image/jpeg", 0.55),
      width: medium.width,
      height: medium.height,
      reduced,
    };
  } finally {
    bitmap.close();
  }
}
