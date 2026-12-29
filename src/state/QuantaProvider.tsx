import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SupportedChainConfig, TokenRegistry } from "@anomaorg/anoma-app-sdk";
import {
  createGeneratedAccount,
  createPasskeyAccount,
  loadAccount,
  updateStoredDisplayName,
  type LiveAccount,
} from "../lib/anoma/account";
import { loadChains, pickBsc, pickUsdt, pingIndexer, type ConfigSource } from "../lib/anoma/api";
import { readShieldedBalance } from "../lib/anoma/balance";
import { ensureSdk } from "../lib/anoma/sdk";
import { friendlyError } from "../lib/errors";
import { parseUnits } from "../lib/money";
import {
  readMode,
  readPreviewBalance,
  writeMode,
  writePreviewBalance,
  type Mode,
} from "../lib/store";

type Theme = "light" | "dark";

type QuantaContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  sdkReady: boolean;
  sdkError: string | null;
  account: LiveAccount | null;
  accountLoading: boolean;
  createDeviceAccount: (displayName?: string) => Promise<void>;
  createPasskey: (displayName?: string) => Promise<void>;
  setDisplayName: (displayName: string) => void;
  chain: SupportedChainConfig | null;
  token: TokenRegistry | null;
  configSource: ConfigSource | null;
  configWarning: string | null;
  indexerOk: boolean | null;
  refreshNetwork: () => Promise<void>;
  mode: Mode;
  setMode: (mode: Mode) => void;
  liveBalance: bigint | null;
  previewBalance: bigint;
  setPreviewBalance: (amount: bigint) => void;
  refreshBalance: () => Promise<void>;
  balanceError: string | null;
  spendable: bigint;
};

const QuantaContext = createContext<QuantaContextValue | null>(null);

function readTheme(): Theme {
  return localStorage.getItem("quanta.theme") === "dark" ? "dark" : "light";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0b0b0f" : "#fafaf9");
}

export function QuantaProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => readTheme());
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState<string | null>(null);
  const [account, setAccount] = useState<LiveAccount | null>(null);
  const [accountLoading, setAccountLoading] = useState(true);
  const [chain, setChain] = useState<SupportedChainConfig | null>(null);
  const [token, setToken] = useState<TokenRegistry | null>(null);
  const [configSource, setConfigSource] = useState<ConfigSource | null>(null);
  const [configWarning, setConfigWarning] = useState<string | null>(null);
  const [indexerOk, setIndexerOk] = useState<boolean | null>(null);
  const [mode, setModeState] = useState<Mode>(() => readMode());
  const [liveBalance, setLiveBalance] = useState<bigint | null>(null);
  const [previewBalance, setPreviewBalanceState] = useState<bigint>(0n);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    localStorage.setItem("quanta.theme", next);
    applyTheme(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "light" ? "dark" : "light");
  }, [setTheme, theme]);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const refreshNetwork = useCallback(async () => {
    const loaded = await loadChains();
    const bsc = pickBsc(loaded.chains);
    setChain(bsc);
    setToken(pickUsdt(bsc));
    setConfigSource(loaded.source);
    setConfigWarning(loaded.warning);
    setIndexerOk(await pingIndexer());
  }, []);

  const refreshBalance = useCallback(async () => {
    if (!account || !chain || !token) return;
    setBalanceError(null);
    try {
      const result = await readShieldedBalance(account.keyring, chain, token);
      setLiveBalance(result.amount);
    } catch (error) {
      setLiveBalance(0n);
      setBalanceError(friendlyError(error));
    }
  }, [account, chain, token]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await ensureSdk();
        if (cancelled) return;
        setSdkReady(true);
        const existing = await loadAccount();
        if (!cancelled) setAccount(existing);
        await refreshNetwork();
        if (tokenDecimalsReady()) {
          const stored = readPreviewBalance();
          try {
            setPreviewBalanceState(parseUnits(stored === "0" ? "0" : stored, 18));
          } catch {
            setPreviewBalanceState(0n);
          }
        }
      } catch (error) {
        if (!cancelled) setSdkError(friendlyError(error));
      } finally {
        if (!cancelled) setAccountLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshNetwork]);

  useEffect(() => {
    if (account && chain && token) {
      void refreshBalance();
    }
  }, [account, chain, token, refreshBalance]);

  const createDeviceAccount = useCallback(async (displayName?: string) => {
    const created = await createGeneratedAccount(displayName);
    setAccount(created);
  }, []);

  const createPasskey = useCallback(async (displayName?: string) => {
    const created = await createPasskeyAccount(displayName);
    setAccount(created);
  }, []);

  const setDisplayName = useCallback((displayName: string) => {
    const name = updateStoredDisplayName(displayName);
    setAccount((current) => (current ? { ...current, displayName: name } : current));
  }, []);

  const setMode = useCallback((next: Mode) => {
    setModeState(next);
    writeMode(next);
  }, []);

  const setPreviewBalance = useCallback(
    (amount: bigint) => {
      setPreviewBalanceState(amount);
      const decimals = token?.decimals ?? 18;
      const base = 10n ** BigInt(decimals);
      const whole = amount / base;
      const frac = (amount % base).toString().padStart(decimals, "0").replace(/0+$/, "");
      writePreviewBalance(frac ? `${whole}.${frac}` : whole.toString());
    },
    [token],
  );

  const spendable = mode === "live" ? (liveBalance ?? 0n) : previewBalance;

  const value = useMemo<QuantaContextValue>(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      sdkReady,
      sdkError,
      account,
      accountLoading,
      createDeviceAccount,
      createPasskey,
      setDisplayName,
      chain,
      token,
      configSource,
      configWarning,
      indexerOk,
      refreshNetwork,
      mode,
      setMode,
      liveBalance,
      previewBalance,
      setPreviewBalance,
      refreshBalance,
      balanceError,
      spendable,
    }),
    [
      theme,
      setTheme,
      toggleTheme,
      sdkReady,
      sdkError,
      account,
      accountLoading,
      createDeviceAccount,
      createPasskey,
      setDisplayName,
      chain,
      token,
      configSource,
      configWarning,
      indexerOk,
      refreshNetwork,
      mode,
      setMode,
      liveBalance,
      previewBalance,
      setPreviewBalance,
      refreshBalance,
      balanceError,
      spendable,
    ],
  );

  return <QuantaContext.Provider value={value}>{children}</QuantaContext.Provider>;
}

function tokenDecimalsReady() {
  return true;
}

export function useQuanta() {
  const value = useContext(QuantaContext);
  if (!value) throw new Error("useQuanta must be used within QuantaProvider");
  return value;
}
