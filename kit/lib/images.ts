import "server-only";
import sharp from "sharp";

// Turns an uploaded photo into what the site stores: a full-size WebP with the camera's
// metadata (GPS position, device, dates) removed, and a heavily blurred preview that is the
// only thing a visitor without access ever receives.
export async function processPhoto(input: Buffer) {
  const base = sharp(input, { failOn: "error" }).rotate();
  const full = await base
    .clone()
    .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer({ resolveWithObject: true });
  // Shrinking to a few dozen pixels first means no detail survives, whatever the blur radius.
  const tiny = await base.clone().resize({ width: 32, height: 32, fit: "inside" }).toBuffer();
  const preview = await sharp(tiny)
    .resize({ width: 640, height: Math.max(1, Math.round((640 * full.info.height) / full.info.width)), fit: "fill", kernel: "cubic" })
    .blur(12)
    .modulate({ brightness: 0.8 })
    .webp({ quality: 60 })
    .toBuffer();
  return { full: full.data, preview, width: full.info.width, height: full.info.height };
}

// Square avatar or wide cover, metadata removed.
export async function processSiteImage(input: Buffer, kind: "avatar" | "cover") {
  const size = kind === "avatar" ? { width: 512, height: 512 } : { width: 2400, height: 1000 };
  return sharp(input, { failOn: "error" }).rotate().resize({ ...size, fit: "cover", position: "attention" }).webp({ quality: 84 }).toBuffer();
}
