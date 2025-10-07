import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const bucket = process.env.S3_BUCKET;
const region = process.env.AWS_REGION ?? "us-east-1";
const mockBaseUrl = process.env.S3_PUBLIC_BASE_URL ?? "http://localhost:4000/mock-audio";

let s3Client: S3Client | null = null;
if (bucket) {
  s3Client = new S3Client({ region });
}

type SignedUploadOptions = {
  sessionId: string;
  contentType: string;
  expiresInSeconds?: number;
};

export async function createSignedUploadUrl({
  sessionId,
  contentType,
  expiresInSeconds = 900
}: SignedUploadOptions) {
  if (!s3Client || !bucket || process.env.NODE_ENV === "test") {
    const key = `tests/${sessionId}/${randomUUID()}.webm`;
    return {
      uploadUrl: `${mockBaseUrl}/${key}`,
      publicUrl: `${mockBaseUrl}/${key}`,
      key,
      expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString()
    };
  }

  const key = `sessions/${sessionId}/${randomUUID()}.webm`;
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
    Metadata: {
      sessionId
    },
    ServerSideEncryption: "AES256"
  });

  const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: expiresInSeconds });

  const publicBase = process.env.S3_PUBLIC_BASE_URL;
  const publicUrl = publicBase ? `${publicBase.replace(/\/$/, "")}/${key}` : uploadUrl;

  return {
    uploadUrl,
    publicUrl,
    key,
    expiresAt: new Date(Date.now() + expiresInSeconds * 1000).toISOString()
  };
}
