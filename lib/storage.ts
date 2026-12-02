import sharp from "sharp";
import path from "path";
import { promises as fs } from "fs";
import crypto from "crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

const MAX_BYTES = 6 * 1024 * 1024;

export const uploadDir = () => path.resolve(process.cwd(), process.env.UPLOAD_DIR || "./uploads");

/**
 * Resizes + compresses an image (good for slow mobile data in Jaffna) and stores it.
 * STORAGE=local -> ./uploads, served by /api/files/<name>
 * STORAGE=r2    -> Cloudflare R2, returns the public CDN URL
 */
export async function saveImage(input: Buffer, kind: "item" | "logo" | "cover", restaurantId: string): Promise<string> {
  if (input.length > MAX_BYTES) throw new Error("Image is larger than 6 MB");
  const size = kind === "logo" ? 400 : kind === "cover" ? 1600 : 900;
  let out: Buffer;
  try {
    out = await sharp(input).rotate().resize({ width: size, height: size, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
  } catch {
    throw new Error("File is not a valid image");
  }
  const name = `${restaurantId}-${crypto.randomBytes(8).toString("hex")}.webp`;

  if (process.env.STORAGE === "r2") {
    const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = process.env;
    if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_URL)
      throw new Error("R2 storage is selected but R2_* settings are missing");
    const s3 = new S3Client({
      region: "auto",
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    });
    await s3.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: name,
        Body: out,
        ContentType: "image/webp",
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    return `${R2_PUBLIC_URL.replace(/\/$/, "")}/${name}`;
  }

  await fs.mkdir(uploadDir(), { recursive: true });
  await fs.writeFile(path.join(uploadDir(), name), out);
  return `/api/files/${name}`;
}
