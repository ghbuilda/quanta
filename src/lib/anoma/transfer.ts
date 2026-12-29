import {
  decodePayAddress,
  getUserPublicKeysFromKeyring,
  isValidPayAddress,
  ParametersDraftResolver,
  PayloadBuilder,
  TransferBuilder,
  type AppResource,
  type Parameters,
  type SupportedChainConfig,
  type TokenRegistry,
  type UserKeyring,
} from "@anomaorg/anoma-app-sdk";
import { estimateFee, getTransactionResult, submitTransfer } from "./api";
import { ensureSdk, normalizeVerifyingKey } from "./sdk";

export type Recipient = {
  payAddress: string;
  amount: bigint;
  label?: string;
};

export type BuiltTransfer = {
  payload: Parameters;
  fee: bigint;
  feeSource: "live" | "unavailable";
  recipients: Recipient[];
  signed: true;
};

async function buildPayload(
  keyring: UserKeyring,
  chain: SupportedChainConfig,
  token: TokenRegistry,
  resources: AppResource[],
  recipients: Recipient[],
  fee: bigint,
): Promise<Parameters> {
  const builder = await TransferBuilder.init(
    normalizeVerifyingKey(chain.transferLogicVerifyingKey),
  );
  const resolver = new ParametersDraftResolver(
    builder,
    getUserPublicKeysFromKeyring(keyring),
    keyring.nullifierKeyPair.nk,
    chain,
  );

  for (const recipient of recipients) {
    if (!isValidPayAddress(recipient.payAddress)) {
      throw new Error(`Invalid Pay Address for ${recipient.label ?? "a recipient"}.`);
    }
    if (recipient.amount <= 0n) {
      throw new Error("Each recipient needs a positive amount.");
    }
    resolver.addReceiver({
      type: "AnomaAddress",
      userPublicKeys: decodePayAddress(recipient.payAddress),
      quantity: recipient.amount,
      token,
    });
  }

  if (fee > 0n) {
    resolver.addReceiver({
      type: "AnomaAddress",
      userPublicKeys: chain.feePublicKeys,
      quantity: fee,
      token,
    });
  }

  const resolved = resolver.build(
    resources.filter((resource) => resource.chainId === chain.chainId),
  );
  return new PayloadBuilder(resolved)
    .withAuthorization(keyring.authorityKeyPair.privateKey)
    .build();
}

export async function buildSignedMultiTransfer(options: {
  keyring: UserKeyring;
  chain: SupportedChainConfig;
  token: TokenRegistry;
  resources: AppResource[];
  recipients: Recipient[];
  tryLiveFee: boolean;
}): Promise<BuiltTransfer> {
  await ensureSdk();
  const { keyring, chain, token, resources, recipients, tryLiveFee } = options;
  if (resources.length === 0) {
    throw new Error("There is no shielded balance to spend.");
  }

  let fee = 0n;
  let feeSource: BuiltTransfer["feeSource"] = "unavailable";

  if (tryLiveFee) {
    try {
      for (let i = 0; i < 4; i += 1) {
        const draft = await buildPayload(keyring, chain, token, resources, recipients, fee);
        const next = await estimateFee(chain.network, token.address, draft);
        feeSource = "live";
        if (next <= fee) break;
        fee = next;
      }
    } catch {
      fee = 0n;
      feeSource = "unavailable";
    }
  }

  const payload = await buildPayload(
    keyring,
    chain,
    token,
    resources,
    recipients,
    fee,
  );

  return { payload, fee, feeSource, recipients, signed: true };
}

export async function submitLiveTransfer(
  chain: SupportedChainConfig,
  payload: Parameters,
) {
  const { requestId } = await submitTransfer(chain.network, payload);
  for (;;) {
    const result = await getTransactionResult(requestId);
    if (result.status === "failed") {
      throw new Error(result.error ?? "The transfer could not be completed.");
    }
    if (result.status === "completed") return result;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

export async function createPreviewResource(
  keyring: UserKeyring,
  chain: SupportedChainConfig,
  token: TokenRegistry,
  quantity: bigint,
): Promise<AppResource> {
  await ensureSdk();
  const builder = await TransferBuilder.init(
    normalizeVerifyingKey(chain.transferLogicVerifyingKey),
  );
  const mint = builder.client.createMintResources({
    userAddress: "0x0000000000000000000000000000000000000001",
    forwarderAddress: chain.forwarderAddress,
    token: token.address,
    quantity,
    keyring,
  });
  return {
    ...mint.createdResource.encode(),
    chainId: chain.chainId,
    network: chain.network,
    erc20TokenAddress: token.address,
    forwarder: chain.forwarderAddress,
  };
}

export function summarizePayload(payload: Parameters) {
  const consumed = payload.resources.filter((item) => "consumed" in item).length;
  const created = payload.resources.filter((item) => "created" in item).length;
  const signed = payload.resources.some((item) => {
    if (!("consumed" in item)) return false;
    const witness = item.consumed.witnessData as {
      TokenTransferPersistent?: { senderAuthorizationSignature?: string };
    };
    return Boolean(witness.TokenTransferPersistent?.senderAuthorizationSignature);
  });
  return { consumed, created, signed, resourceCount: payload.resources.length };
}
