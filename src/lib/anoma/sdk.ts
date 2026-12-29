import { initSdk } from "@anomaorg/anoma-app-sdk";

let ready: Promise<void> | null = null;

export function ensureSdk(): Promise<void> {
  ready ??= Promise.resolve(initSdk()).then(() => undefined);
  return ready;
}

export function normalizeVerifyingKey(value: string): string {
  return value.replace(/^0x/, "");
}
