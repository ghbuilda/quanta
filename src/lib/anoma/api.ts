import type {
  EncryptedResource,
  FeeResponse,
  Parameters,
  SupportedChainConfig,
  TokenRegistry,
} from "@anomaorg/anoma-app-sdk";
import {
  bigIntReplacer,
  fromHex,
  normalizeHex,
} from "@anomaorg/anoma-app-sdk/primitives";
import type { Address, Hex } from "viem";
import { classifyHttp, ServiceError } from "../errors";
import { FALLBACK_BSC_CHAIN } from "./fallbackConfig";

export const BACKEND_URL = "https://pay.v2.prod.heliax.app";
export const INDEXER_URL = "https://galileo.v2.prod.heliax.app";
export const CONFIG_CACHE_KEY = "quanta.chainConfig.v1";

type NetworkConfiguration = Omit<
  SupportedChainConfig,
  "network" | "tokens" | "feePublicKeys"
> & {
  chain: string;
  tokens: Omit<TokenRegistry, "network">[];
  feeAuthorityPk: string;
  feeDiscoveryPk: string;
  feeEncryptionPk: string;
  feeNullifierKeyCommitment: string;
};

export type TransactionResult = {
  requestId: string;
  status:
    | "pending"
    | "validating"
    | "proofGeneration"
    | "broadcast"
    | "completed"
    | "failed";
  transactionHash?: Hex | null;
  error?: string | null;
};

type IndexerResources = {
  resources: {
    chain: number;
    resources: {
      resource_payload: { blob: string };
      transaction_hash: string;
      transaction_timestamp: number;
    }[];
  }[];
};

type NullifyingTransactions = {
  chain_id: number;
  contract_address: Address;
  nullifiers: { tag: string; transaction_hash: string; timestamp: number }[];
}[];

export type ConfigSource = "live" | "cache" | "fallback";

export type LoadedConfig = {
  chains: SupportedChainConfig[];
  source: ConfigSource;
  warning: string | null;
};

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new ServiceError(
      "Could not reach AnomaPay. Check your connection and try again.",
      "network",
    );
  }
  if (!response.ok) {
    throw classifyHttp(response.status, await response.text());
  }
  return (await response.json()) as T;
}

function post<T>(url: string, body: unknown) {
  return request<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body, bigIntReplacer),
  });
}

function mapConfiguration(config: NetworkConfiguration): SupportedChainConfig {
  return {
    ...config,
    network: config.chain,
    tokens: config.tokens.map((token) => ({ ...token, network: config.chain })),
    feePublicKeys: {
      authorityPublicKey: fromHex(`0x${config.feeAuthorityPk.replace(/^0x/, "")}`),
      discoveryPublicKey: fromHex(`0x${config.feeDiscoveryPk.replace(/^0x/, "")}`),
      encryptionPublicKey: fromHex(`0x${config.feeEncryptionPk.replace(/^0x/, "")}`),
      nullifierKeyCommitment: fromHex(
        `0x${config.feeNullifierKeyCommitment.replace(/^0x/, "")}`,
      ),
    },
  };
}

function readCachedChains(): SupportedChainConfig[] | null {
  try {
    const raw = localStorage.getItem(CONFIG_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { chains: SerializedChain[] };
    return parsed.chains.map(deserializeChain);
  } catch {
    return null;
  }
}

type SerializedChain = Omit<SupportedChainConfig, "feePublicKeys"> & {
  feePublicKeys: {
    authorityPublicKey: string;
    discoveryPublicKey: string;
    encryptionPublicKey: string;
    nullifierKeyCommitment: string;
  };
};

function serializeChain(chain: SupportedChainConfig): SerializedChain {
  const hex = (bytes: Uint8Array) =>
    Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return {
    ...chain,
    feePublicKeys: {
      authorityPublicKey: hex(chain.feePublicKeys.authorityPublicKey),
      discoveryPublicKey: hex(chain.feePublicKeys.discoveryPublicKey),
      encryptionPublicKey: hex(chain.feePublicKeys.encryptionPublicKey),
      nullifierKeyCommitment: hex(chain.feePublicKeys.nullifierKeyCommitment),
    },
  };
}

function deserializeChain(chain: SerializedChain): SupportedChainConfig {
  return {
    ...chain,
    feePublicKeys: {
      authorityPublicKey: fromHex(`0x${chain.feePublicKeys.authorityPublicKey}`),
      discoveryPublicKey: fromHex(`0x${chain.feePublicKeys.discoveryPublicKey}`),
      encryptionPublicKey: fromHex(`0x${chain.feePublicKeys.encryptionPublicKey}`),
      nullifierKeyCommitment: fromHex(`0x${chain.feePublicKeys.nullifierKeyCommitment}`),
    },
  };
}

function cacheChains(chains: SupportedChainConfig[]) {
  localStorage.setItem(
    CONFIG_CACHE_KEY,
    JSON.stringify({ savedAt: Date.now(), chains: chains.map(serializeChain) }),
  );
}

export async function loadChains(): Promise<LoadedConfig> {
  try {
    const { configurations } = await request<{
      configurations: NetworkConfiguration[];
    }>(`${BACKEND_URL}/configuration/all`);
    const chains = configurations.filter((config) => config.enabled).map(mapConfiguration);
    cacheChains(chains);
    return { chains, source: "live", warning: null };
  } catch (error) {
    const cached = readCachedChains();
    const warning =
      error instanceof ServiceError
        ? error.message
        : "Could not load live network details.";
    if (cached?.length) {
      return { chains: cached, source: "cache", warning };
    }
    return {
      chains: [FALLBACK_BSC_CHAIN],
      source: "fallback",
      warning,
    };
  }
}

export function pickBsc(chains: SupportedChainConfig[]): SupportedChainConfig {
  const bsc = chains.find(
    (chain) => chain.chainId === 56 || chain.network === "bsc",
  );
  if (!bsc) throw new Error("BNB Smart Chain is not available on AnomaPay right now.");
  return bsc;
}

export function pickUsdt(chain: SupportedChainConfig): TokenRegistry {
  const usdt = chain.tokens.find(
    (token) =>
      token.symbol.toUpperCase() === "USDT" ||
      token.address.toLowerCase() ===
        "0x55d398326f99059ff775485246999027b3197955",
  );
  if (!usdt) throw new Error("USDT is not available on this network right now.");
  return usdt;
}

export async function getEncryptedResources(keyPair: {
  privateKey: Hex;
  publicKey: Hex;
}): Promise<EncryptedResource[]> {
  const getTags = () =>
    request<IndexerResources>(`${INDEXER_URL}/tags`, {
      headers: { "x-discovery-key": keyPair.privateKey },
    });

  const { resources } = await getTags().catch(async (error: unknown) => {
    if (!(error instanceof ServiceError) || error.status !== 401) throw error;
    await post(`${INDEXER_URL}/add_key`, {
      public_key: keyPair.publicKey,
      secret_key: keyPair.privateKey,
    });
    return getTags();
  });

  return resources.flatMap((group) =>
    group.resources.map((resource) => ({
      payload: `0x${normalizeHex(resource.resource_payload.blob)}` as const,
      transactionHash: resource.transaction_hash,
      transactionTimestamp: resource.transaction_timestamp,
      chainId: group.chain,
    })),
  );
}

export async function getSpentNullifiers(nullifiers: string[]): Promise<Set<string>> {
  if (nullifiers.length === 0) return new Set();
  const spent = await post<NullifyingTransactions>(
    `${INDEXER_URL}/nullifying-transactions`,
    { nullifiers },
  );
  return new Set(
    spent.flatMap((contract) => contract.nullifiers.map((n) => normalizeHex(n.tag))),
  );
}

const toBackendParameters = ({ resources }: Parameters) => {
  const format = <T extends { resource: Record<string, unknown> }>(item: T) => ({
    ...item,
    resource: Object.fromEntries(
      Object.entries(item.resource).map(([key, value]) => [
        key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`),
        value,
      ]),
    ),
  });
  return {
    resources: resources.map((resource) =>
      "consumed" in resource
        ? { consumed: format(resource.consumed as { resource: Record<string, unknown> }) }
        : { created: format(resource.created as { resource: Record<string, unknown> }) },
    ),
  };
};

export async function estimateFee(
  network: string,
  feeToken: Address,
  parameters: Parameters,
): Promise<bigint> {
  const { baseFee, percentageFee } = await post<FeeResponse>(
    `${BACKEND_URL}/transactions/${network}/estimate-fee`,
    { feeToken, transaction: toBackendParameters(parameters) },
  );
  const [base, percentage] = [BigInt(baseFee), BigInt(percentageFee)];
  return base > percentage ? base : percentage;
}

export function submitTransfer(network: string, parameters: Parameters) {
  return post<{ requestId: string }>(
    `${BACKEND_URL}/transactions/${network}`,
    toBackendParameters(parameters),
  );
}

export function getTransactionResult(requestId: string) {
  return request<TransactionResult>(`${BACKEND_URL}/transactions/${requestId}`);
}

export async function pingIndexer(): Promise<boolean> {
  try {
    const health = await request<{ status?: string }>(`${INDEXER_URL}/health`);
    return health.status === "ok";
  } catch {
    return false;
  }
}
