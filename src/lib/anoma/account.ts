import {
  createUserKeyring,
  createUserKeyringFromPasskey,
  fromUserKeyringJson,
  getPayAddressFromKeyring,
  toUserKeyringJson,
  type UserKeyring,
  type UserKeyringJson,
} from "@anomaorg/anoma-app-sdk";
import { ensureSdk } from "./sdk";

const ACCOUNT_KEY = "quanta.account.v1";
const PASSKEY_SALT = "quanta:anomapay:v1";
const PASSKEY_ID_KEY = "quanta.passkey.v1";

export const DEFAULT_DISPLAY_NAME = "Daries";

export type StoredAccount = {
  kind: "generated" | "passkey";
  createdAt: number;
  keyring: UserKeyringJson;
  payAddress: string;
  displayName: string;
};

export type LiveAccount = {
  kind: StoredAccount["kind"];
  keyring: UserKeyring;
  payAddress: string;
  displayName: string;
};

export function normalizeDisplayName(value?: string | null): string {
  const trimmed = (value ?? "").trim().replace(/\s+/g, " ");
  return trimmed || DEFAULT_DISPLAY_NAME;
}

function persist(account: StoredAccount) {
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}

export function readStoredAccount(): StoredAccount | null {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY);
    return raw ? (JSON.parse(raw) as StoredAccount) : null;
  } catch {
    return null;
  }
}

export async function loadAccount(): Promise<LiveAccount | null> {
  await ensureSdk();
  const stored = readStoredAccount();
  if (!stored) return null;
  const keyring = fromUserKeyringJson(stored.keyring);
  const displayName = normalizeDisplayName(stored.displayName);
  const payAddress = stored.payAddress || getPayAddressFromKeyring(keyring);
  if (stored.displayName !== displayName || stored.payAddress !== payAddress) {
    persist({ ...stored, displayName, payAddress });
  }
  return {
    kind: stored.kind,
    keyring,
    payAddress,
    displayName,
  };
}

export async function createGeneratedAccount(displayName?: string): Promise<LiveAccount> {
  await ensureSdk();
  const keyring = createUserKeyring();
  const payAddress = getPayAddressFromKeyring(keyring);
  const name = normalizeDisplayName(displayName);
  persist({
    kind: "generated",
    createdAt: Date.now(),
    keyring: toUserKeyringJson(keyring),
    payAddress,
    displayName: name,
  });
  return { kind: "generated", keyring, payAddress, displayName: name };
}

export function updateStoredDisplayName(displayName: string): string {
  const stored = readStoredAccount();
  const name = normalizeDisplayName(displayName);
  if (!stored) return name;
  persist({ ...stored, displayName: name });
  return name;
}

function randomChallenge(): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(32));
}

function prfSalt(): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(PASSKEY_SALT);
}

async function createPasskeyCredential(): Promise<PublicKeyCredential> {
  const userId = crypto.getRandomValues(new Uint8Array(16));
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: randomChallenge(),
      rp: { name: "Quanta", id: window.location.hostname },
      user: {
        id: userId,
        name: `quanta-${Date.now()}`,
        displayName: DEFAULT_DISPLAY_NAME,
      },
      pubKeyCredParams: [
        { type: "public-key", alg: -7 },
        { type: "public-key", alg: -257 },
      ],
      authenticatorSelection: {
        residentKey: "preferred",
        userVerification: "preferred",
      },
      timeout: 60_000,
      extensions: {
        prf: { eval: { first: prfSalt() } },
      } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error("Passkey creation was cancelled.");
  localStorage.setItem(
    PASSKEY_ID_KEY,
    btoa(String.fromCharCode(...new Uint8Array(credential.rawId))),
  );
  return credential;
}

async function getPasskeyCredential(): Promise<PublicKeyCredential> {
  const storedId = localStorage.getItem(PASSKEY_ID_KEY);
  const allowCredentials = storedId
    ? [
        {
          type: "public-key" as const,
          id: Uint8Array.from(atob(storedId), (c) => c.charCodeAt(0)),
        },
      ]
    : undefined;
  const credential = (await navigator.credentials.get({
    publicKey: {
      challenge: randomChallenge(),
      timeout: 60_000,
      userVerification: "preferred",
      allowCredentials,
      extensions: {
        prf: { eval: { first: prfSalt() } },
      } as AuthenticationExtensionsClientInputs,
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error("Passkey sign-in was cancelled.");
  return credential;
}

function hasPrf(credential: PublicKeyCredential): boolean {
  const results = credential.getClientExtensionResults() as {
    prf?: { results?: { first?: ArrayBuffer } };
  };
  return Boolean(results.prf?.results?.first);
}

export async function createPasskeyAccount(displayName?: string): Promise<LiveAccount> {
  await ensureSdk();
  if (!window.PublicKeyCredential) {
    throw new Error("This browser does not support passkeys.");
  }
  let credential = await createPasskeyCredential();
  if (!hasPrf(credential)) {
    credential = await getPasskeyCredential();
  }
  const keyring = createUserKeyringFromPasskey(credential, PASSKEY_SALT);
  const payAddress = getPayAddressFromKeyring(keyring);
  const name = normalizeDisplayName(displayName);
  persist({
    kind: "passkey",
    createdAt: Date.now(),
    keyring: toUserKeyringJson(keyring),
    payAddress,
    displayName: name,
  });
  return { kind: "passkey", keyring, payAddress, displayName: name };
}

export async function unlockPasskeyAccount(): Promise<LiveAccount> {
  await ensureSdk();
  const credential = await getPasskeyCredential();
  const keyring = createUserKeyringFromPasskey(credential, PASSKEY_SALT);
  const payAddress = getPayAddressFromKeyring(keyring);
  const displayName = normalizeDisplayName(readStoredAccount()?.displayName);
  persist({
    kind: "passkey",
    createdAt: Date.now(),
    keyring: toUserKeyringJson(keyring),
    payAddress,
    displayName,
  });
  return { kind: "passkey", keyring, payAddress, displayName };
}

export function clearAccount() {
  localStorage.removeItem(ACCOUNT_KEY);
}

export async function createEphemeralPayAddress(): Promise<{
  payAddress: string;
  keyring: UserKeyringJson;
}> {
  await ensureSdk();
  const keyring = createUserKeyring();
  return {
    payAddress: getPayAddressFromKeyring(keyring),
    keyring: toUserKeyringJson(keyring),
  };
}
