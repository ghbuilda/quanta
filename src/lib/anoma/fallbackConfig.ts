import { fromHex } from "@anomaorg/anoma-app-sdk/primitives";
import type { SupportedChainConfig, TokenRegistry } from "@anomaorg/anoma-app-sdk";

const BSC_USDT: TokenRegistry = {
  symbol: "USDT",
  name: "Tether USD",
  decimals: 18,
  address: "0x55d398326f99059fF775485246999027B3197955",
  network: "bsc",
  feeEnabled: true,
};

const BSC_USDC: TokenRegistry = {
  symbol: "USDC",
  name: "USD Coin",
  decimals: 18,
  address: "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d",
  network: "bsc",
  feeEnabled: true,
};

/**
 * Last-known BNB Smart Chain details used only when the live configuration
 * endpoint cannot be reached. Live mode always prefers a fresh fetch.
 */
export const FALLBACK_BSC_CHAIN: SupportedChainConfig = {
  chainId: 56,
  enabled: true,
  testnet: false,
  network: "bsc",
  networkName: "BNB Smart Chain",
  explorerUrl: "https://bscscan.com",
  explorerName: "BscScan",
  protocolAdapterAddress: "0x96F77C57a9fD3C3bD9fa249dEd3D81335BFD053b",
  forwarderAddress: "0x4902fDf89CaA9F5957892367FE6ef2fa65Daa607",
  genericCallForwarderAddress: "0xd6809e7fee86a353986ddda268d081559b722bcc",
  transferLogicVerifyingKey:
    "bcab4a348e091a47923a602d09d79077ff8a31f227355c9acdf628b6900db9f3",
  genericCallLogicVerifyingKey:
    "3f3c5332e8a24ab34a30884f6761e1cb4eca8293f991e5a3a141b8e5a3ccf09f",
  percentageFee: 0,
  baseFee: 0,
  resourceFee: 0,
  tokens: [BSC_USDT, BSC_USDC],
  feePublicKeys: {
    authorityPublicKey: fromHex(
      "0x03686d8de6a67b1a968341f0905262a14390ed15fe3cd162ceb81b3d4fdf47fd5c",
    ),
    discoveryPublicKey: fromHex(
      "0x02fd2a878febe36d6f57169e690bcaf8a928c677e41c6e6217a605d6a4b89a960d",
    ),
    encryptionPublicKey: fromHex(
      "0x023b99eaf171f57ff084294bdaf344b38b432a33b3e1398d750b3ce37ff3f269dd",
    ),
    nullifierKeyCommitment: fromHex(
      "0x74df491f5ab2a755887cb75e4c6d6562d237bd13a9ae72f9539e6cd290de994b",
    ),
  },
};
