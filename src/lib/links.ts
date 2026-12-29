import { decryptJson, encryptJson } from "@anomaorg/anoma-app-sdk";
import { fromBase64, generateRandomBytes, toBase64 } from "@anomaorg/anoma-app-sdk/primitives";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(value: string): Uint8Array {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return fromBase64(padded + pad);
}

export async function encodeFragment(payload: unknown): Promise<string> {
  const key = Uint8Array.from(generateRandomBytes(32));
  const encrypted = await encryptJson(key, payload);
  const packed = JSON.stringify({ v: 1, k: toBase64Url(key), d: encrypted });
  return toBase64Url(encoder.encode(packed));
}

export async function decodeFragment<T>(fragment: string): Promise<T> {
  const packed = JSON.parse(decoder.decode(fromBase64Url(fragment))) as {
    v: number;
    k: string;
    d: string;
  };
  const key = Uint8Array.from(fromBase64Url(packed.k));
  return decryptJson<T>(key, packed.d, (_key, value) => value);
}

export function readHashParam(name: string): string | null {
  const hash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const params = new URLSearchParams(hash);
  return params.get(name);
}

export function writeHashParam(name: string, value: string): void {
  const params = new URLSearchParams();
  params.set(name, value);
  window.location.hash = params.toString();
}
