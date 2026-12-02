/**
 * Cloudflare R2 storage for uploads (videos and images). Files go straight from the admin's
 * browser to R2 using short-lived signed URLs, so large videos never pass through this server.
 * If the R2 variables are not set, uploads fall back to the database (small files only).
 */
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const endpoint = (process.env.R2_ENDPOINT || (process.env.R2_ACCOUNT_ID ? `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : "")).replace(/\/$/, "");
const bucket = process.env.R2_BUCKET;
const publicBase = (process.env.R2_PUBLIC_URL || "").replace(/\/$/, "");

export const r2Enabled = Boolean(endpoint && bucket && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY);

const client = r2Enabled
  ? new S3Client({
      region: "auto",
      forcePathStyle: true,
      endpoint,
      credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
      // Browsers cannot send the checksum headers newer SDKs add to signed uploads.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    })
  : null;

/** Signed URL the browser uses to PUT the file directly into the bucket (valid 1 hour). */
export function signUpload(key, contentType) {
  return getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }), {
    expiresIn: 3600,
  });
}

/** URL a visitor's browser loads the file from: the public bucket URL if set, otherwise a signed link. */
export function readUrl(key) {
  if (publicBase) return Promise.resolve(`${publicBase}/${key.split("/").map(encodeURIComponent).join("/")}`);
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 6 * 3600 });
}

/** Reads an object (used to serve images through the API so they work in canvas/PDF exports). */
export async function getObject(key) {
  const out = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  return Buffer.from(await out.Body.transformToByteArray());
}

export function removeObject(key) {
  return client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export const r2Info = () => ({ enabled: r2Enabled, bucket: r2Enabled ? bucket : null, publicUrl: Boolean(publicBase) });
