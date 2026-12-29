import { Link } from "react-router-dom";
import { Avatar, Banner, EmptyState, Skeleton } from "../components/ui";
import { formatUnits } from "../lib/money";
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
      <div className="stack" style={{ marginBottom: 8 }}>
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
      </div>
      <div className="kpi" style={{ marginTop: 18 }}>
        <div className="card">
          <span className="muted">Spendable</span>
          <strong>{token ? `${formatUnits(spendable, token.decimals)} ${token.symbol}` : "—"}</strong>
        </div>
        <div className="card">
          <span className="muted">Live balance</span>
          <strong>
            {token && liveBalance !== null ? `${formatUnits(liveBalance, token.decimals)} ${token.symbol}` : "—"}
          </strong>
        </div>
        <div className="card">
          <span className="muted">Preview balance</span>
          <strong>{token ? `${formatUnits(previewBalance, token.decimals)} ${token.symbol}` : "—"}</strong>
        </div>
      </div>
      <div className="grid-2">
        {splits.length === 0 ? (
          <EmptyState
            title="No splits yet"
            body="Start a revenue split when money needs to reach more than one person."
            action={
              <Link to="/app/splits/new" className="btn btn-primary">
                New split
              </Link>
            }
          />
        ) : (
          <Link to="/app/splits" className="card">
            <div className="person">
              <Avatar name={splits[0].name} />
              <div>
                <h3>Revenue splits</h3>
                <p className="muted">{splits.length} saved on this device</p>
              </div>
            </div>
          </Link>
        )}
        {groups.length === 0 ? (
          <EmptyState
            title="No groups yet"
            body="Open a group for a trip, a dinner, or a shared flat."
            action={
              <Link to="/app/groups/new" className="btn btn-primary">
                New group
              </Link>
            }
          />
        ) : (
          <Link to="/app/groups" className="card">
            <div className="person">
              <Avatar name={groups[0].name} />
              <div>
                <h3>Group settle-up</h3>
                <p className="muted">{groups.length} saved on this device</p>
              </div>
            </div>
          </Link>
        )}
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
