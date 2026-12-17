import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { GetObjectCommand, PutObjectCommand, DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env";

const s3 = env.STORAGE_PROVIDER === "s3" ? new S3Client({ region: env.AWS_REGION }) : null;
const uploadRoot = path.resolve(env.UPLOAD_DIR);

export interface StoredFile { key: string; originalName: string; mimeType: string; size: number }

export async function saveFile(file: Express.Multer.File): Promise<StoredFile> {
  const key = `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: env.AWS_S3_BUCKET, Key: key, Body: file.buffer, ContentType: file.mimetype, ServerSideEncryption: "AES256" }));
  } else {
    await mkdir(uploadRoot, { recursive: true });
    await writeFile(path.join(uploadRoot, key), file.buffer, { flag: "wx" });
  }
  return { key, originalName: path.basename(file.originalname), mimeType: file.mimetype, size: file.size };
}

export async function removeFile(key: string) {
  if (s3) await s3.send(new DeleteObjectCommand({ Bucket: env.AWS_S3_BUCKET, Key: key }));
  else {
    try { await unlink(path.join(uploadRoot, path.basename(key))); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
}

export async function downloadUrl(key: string, originalName: string) {
  if (!s3) return `/api/files/${encodeURIComponent(path.basename(key))}`;
  const filename = encodeURIComponent(path.basename(originalName));
  return getSignedUrl(s3, new GetObjectCommand({
    Bucket: env.AWS_S3_BUCKET,
    Key: key,
    ResponseContentDisposition: `attachment; filename*=UTF-8''${filename}`
  }), { expiresIn: 300 });
}

export async function readLocalFile(key: string) {
  const { readFile } = await import("node:fs/promises");
  return readFile(path.join(uploadRoot, path.basename(key)));
}
