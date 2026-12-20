import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const ALGO = "aes-256-gcm";

function getEncryptionKey(): Buffer {
  const raw = process.env.UPSTREAM_ENCRYPTION_KEY;
  if (!raw) {
    throw new Error("UPSTREAM_ENCRYPTION_KEY belum dikonfigurasi");
  }
  const key = Buffer.from(raw, "hex");
  if (key.length !== 32) {
    throw new Error("UPSTREAM_ENCRYPTION_KEY harus 32 byte (64 karakter hex)");
  }
  return key;
}

export function encryptSecret(plain: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

export function decryptSecret(payload: string): string {
  const key = getEncryptionKey();
  const [version, ivB64, tagB64, dataB64] = payload.split(":");
  if (version !== "v1" || !ivB64 || !tagB64 || !dataB64) {
    throw new Error("Format secret terenkripsi tidak valid");
  }
  const decipher = createDecipheriv(
    ALGO,
    key,
    Buffer.from(ivB64, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const dec = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);
  return dec.toString("utf8");
}

export function hashApiKey(apiKey: string): string {
  return createHash("sha256").update(apiKey).digest("hex");
}

export function generateClientApiKey(): {
  plain: string;
  hash: string;
  prefix: string;
} {
  const raw = randomBytes(24).toString("base64url");
  const plain = `sk-hr-${raw}`;
  return {
    plain,
    hash: hashApiKey(plain),
    prefix: plain.slice(0, 16),
  };
}