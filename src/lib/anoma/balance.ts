import {
  aggregateTokenBalances,
  attachNullifiers,
  deserializeResourcesPayload,
  isAllowedToken,
  NullifierKey,
  pickNonEphemeralResources,
  type AppResource,
  type SupportedChainConfig,
  type TokenRegistry,
  type UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { toHex } from "@anomaorg/anoma-app-sdk/primitives";
import { getEncryptedResources, getSpentNullifiers } from "./api";
import { ensureSdk } from "./sdk";

export type ShieldedBalance = {
  resources: AppResource[];
  amount: bigint;
  token: TokenRegistry;
};

export async function readShieldedBalance(
  keyring: UserKeyring,
  chain: SupportedChainConfig,
  token: TokenRegistry,
): Promise<ShieldedBalance> {
  await ensureSdk();
  const encryptedResources = await getEncryptedResources({
    privateKey: toHex(keyring.discoveryKeyPair.privateKey),
    publicKey: toHex(keyring.discoveryKeyPair.publicKey),
  });

  const decrypted = await deserializeResourcesPayload(
    keyring.encryptionKeyPair.privateKey,
    encryptedResources,
  );
  const owned = attachNullifiers(
    pickNonEphemeralResources(decrypted),
    new NullifierKey(keyring.nullifierKeyPair.nk),
  );
  const spent = await getSpentNullifiers(owned.map((resource) => resource.nullifierHex));

  const available = owned.flatMap((resource): AppResource[] => {
    if (resource.chainId !== chain.chainId) return [];
    if (spent.has(resource.nullifierHex)) return [];
    if (!isAllowedToken(chain.tokens, chain.network, resource.erc20TokenAddress)) {
      return [];
    }
    if (resource.erc20TokenAddress.toLowerCase() !== token.address.toLowerCase()) {
      return [];
    }
    return [
      {
        ...resource.encoded,
        chainId: resource.chainId,
        network: chain.network,
        erc20TokenAddress: resource.erc20TokenAddress,
        forwarder: resource.forwarder,
      },
    ];
  });

  const aggregated = aggregateTokenBalances(available, chain.tokens, {});
  const amount = available.reduce((sum, resource) => sum + resource.quantity, 0n);
  void aggregated;
  return { resources: available, amount, token };
}
