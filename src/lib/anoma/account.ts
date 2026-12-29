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

export type StoredAccount = {
  kind: "generated" | "passkey";
  createdAt: number;
  keyring: UserKeyringJson;
  payAddress: string;
};

export type LiveAccount = {
  kind: StoredAccount["kind"];
  keyring: UserKeyring;
  payAddress: string;
};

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
  return {
    kind: stored.kind,
    keyring,
    payAddress: stored.payAddress || getPayAddressFromKeyring(keyring),
  };
}

export async function createGeneratedAccount(): Promise<LiveAccount> {
  await ensureSdk();
  const keyring = createUserKeyring();
  const payAddress = getPayAddressFromKeyring(keyring);
  persist({
    kind: "generated",
    createdAt: Date.now(),
    keyring: toUserKeyringJson(keyring),
    payAddress,
  });
  return { kind: "generated", keyring, payAddress };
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
        displayName: "Quanta",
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

export async function createPasskeyAccount(): Promise<LiveAccount> {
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
  persist({
    kind: "passkey",
    createdAt: Date.now(),
    keyring: toUserKeyringJson(keyring),
    payAddress,
  });
  return { kind: "passkey", keyring, payAddress };
}

export async function unlockPasskeyAccount(): Promise<LiveAccount> {
  await ensureSdk();
  const credential = await getPasskeyCredential();
  const keyring = createUserKeyringFromPasskey(credential, PASSKEY_SALT);
  const payAddress = getPayAddressFromKeyring(keyring);
  persist({
    kind: "passkey",
    createdAt: Date.now(),
    keyring: toUserKeyringJson(keyring),
    payAddress,
  });
  return { kind: "passkey", keyring, payAddress };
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
