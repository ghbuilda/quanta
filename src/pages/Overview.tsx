import { Link } from "react-router-dom";
import { Banner, Skeleton } from "../components/ui";
import { formatToken } from "../lib/money";
import { readGroups, readSplits } from "../lib/store";
import { useQuanta } from "../state/QuantaProvider";

export function Overview() {
  const {
    account,
    accountLoading,
    sdkReady,
    sdkError,
    token,
    chain,
    configSource,
    configWarning,
    mode,
    spendable,
    liveBalance,
    previewBalance,
  } = useQuanta();
  const splits = readSplits();
  const groups = readGroups();

  if (accountLoading || !sdkReady) {
    return (
      <div className="stack">
        <Skeleton width="40%" />
        <Skeleton />
        <Skeleton width="70%" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Overview</h1>
          <p className="muted">Collect, split, and settle without publishing the amounts.</p>
        </div>
        <Link to="/app/account" className="btn btn-primary">
          {account ? "Account" : "Create account"}
        </Link>
      </div>
      {sdkError ? <Banner tone="warn">{sdkError}</Banner> : null}
      {configWarning ? <Banner tone="warn">{configWarning}</Banner> : null}
      {mode === "preview" ? (
        <Banner>
          Preview is on. Quanta will build and sign a real payment, then settle it on this device.
          No funds move, and no transaction hash is created.
        </Banner>
      ) : (
        <Banner tone="ok">Live is on. Payments use your real shielded balance on BNB Smart Chain.</Banner>
      )}
      <div className="kpi" style={{ marginTop: 18 }}>
        <div className="card">
          <span className="muted">Spendable</span>
          <strong>
            {token ? formatToken(spendable, token.decimals, token.symbol) : "—"}
          </strong>
        </div>
        <div className="card">
          <span className="muted">Live balance</span>
          <strong>
            {token && liveBalance !== null
              ? formatToken(liveBalance, token.decimals, token.symbol)
              : "—"}
          </strong>
        </div>
        <div className="card">
          <span className="muted">Preview balance</span>
          <strong>
            {token ? formatToken(previewBalance, token.decimals, token.symbol) : "—"}
          </strong>
        </div>
      </div>
      <div className="grid-2">
        <Link to="/app/splits" className="card">
          <h3>Revenue splits</h3>
          <p className="muted">{splits.length} saved on this device</p>
        </Link>
        <Link to="/app/groups" className="card">
          <h3>Group settle-up</h3>
          <p className="muted">{groups.length} saved on this device</p>
        </Link>
      </div>
      <p className="muted" style={{ marginTop: 18 }}>
        {chain && token
          ? `${chain.networkName ?? "BNB Smart Chain"} · ${token.symbol} · ${token.decimals} decimals · ${
              configSource === "live" ? "loaded from AnomaPay" : "using last known network details"
            }`
          : "Loading network details…"}
      </p>
    </div>
  );
}
