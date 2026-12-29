import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Banner, PrivateBadge } from "../components/ui";
import { formatDisplay } from "../lib/money";
import { readActivity, readGroups, readSplits, renameOrganizerInGroups, seedPreviewWorkspace } from "../lib/store";
import { useQuanta } from "../state/QuantaProvider";
import { Account } from "./Account";

function when(at: number) {
  const delta = Date.now() - at;
  if (delta < 36e5) return "Just now";
  if (delta < 864e5) return `${Math.round(delta / 36e5)}h ago`;
  return `${Math.round(delta / 864e5)}d ago`;
}

export function Overview() {
  const { account, accountLoading, sdkReady, sdkError, token, configWarning, mode, spendable, previewBalance, setPreviewBalance } = useQuanta();
  const [dismissed, setDismissed] = useState(() => localStorage.getItem("quanta.regionNotice") === "1");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (mode !== "preview" || !account) return;
    let cancelled = false;
    renameOrganizerInGroups(account.payAddress, account.displayName);
    void seedPreviewWorkspace(account.payAddress, account.displayName).then(() => {
      if (cancelled) return;
      if (previewBalance === 0n && token) setPreviewBalance(1250n * 10n ** BigInt(token.decimals));
      setTick((value) => value + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, account, previewBalance, token, setPreviewBalance]);

  const splits = readSplits();
  const groups = readGroups();
  const activity = readActivity();
  const sample = mode === "preview" && localStorage.getItem("quanta.sample.v1") === "1";
  const latest = activity[0];

  if (accountLoading || !sdkReady) {
    return <div className="stack"><div className="skel" /><div className="skel" /></div>;
  }
  if (!account) return <Account />;

  return (
    <div key={tick}>
      <div className="page-head">
        <div>
          <h1>Home</h1>
          <p className="muted">Collect, split, and settle without publishing the amounts.</p>
        </div>
        <div className="row">
          <Link to="/app/splits/new" className="btn btn-primary">New split</Link>
          <Link to="/app/groups/new" className="btn btn-ghost">New group</Link>
        </div>
      </div>
      {sdkError ? <Banner tone="warn">{sdkError}</Banner> : null}
      <div className="notice-row">
        {configWarning && !dismissed ? (
          <div className="notice">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16h.01" />
            </svg>
            <span>AnomaPay is unavailable in this region. Preview still works here.</span>
            <button
              type="button"
              onClick={() => {
                localStorage.setItem("quanta.regionNotice", "1");
                setDismissed(true);
              }}
            >
              Dismiss
            </button>
          </div>
        ) : null}
        {sample ? <div className="pill sample-pill">Sample workspace · Preview only</div> : null}
      </div>

      <div className="balance-card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <span className="kicker">Available</span>
          <PrivateBadge />
        </div>
        <div className="balance-hero">
          {token ? formatDisplay(spendable, token.decimals) : "—"} <span style={{ fontSize: 22 }}>{token?.symbol}</span>
        </div>
        <div className="balance-meta">
          <span>{latest ? `Last receipt · ${latest.title}` : "Private balance on this device"}</span>
          {latest ? <span>{latest.amount}</span> : null}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginBottom: 8, fontSize: 20 }}>Recent activity</h3>
        {activity.length === 0 ? (
          <p className="muted">Receipts appear here after you sign a payment.</p>
        ) : (
          activity.map((item) => (
            <div className="activity-row" key={item.id}>
              <div className="person">
                <Avatar name={item.title} size={36} />
                <div>
                  <strong>{item.title}</strong>
                  <div className="muted caption">{item.detail} · {when(item.at)}</div>
                </div>
              </div>
              <span className="mono">{item.amount}</span>
            </div>
          ))
        )}
      </div>

      <div className="home-grid">
        <div className="card">
          <h3 style={{ marginBottom: 8, fontSize: 20 }}>Splits</h3>
          {splits.length === 0 ? <p className="muted">No splits yet.</p> : splits.slice(0, 4).map((split) => (
            <Link key={split.id} to={`/app/splits/${split.id}`} className="entity-row">
              <div className="person">
                <Avatar name={split.name} />
                <div>
                  <strong>{split.name}</strong>
                  <div className="muted caption">{split.sample ? "Sample data" : split.note} · {split.members.length} members</div>
                </div>
              </div>
              <span className="mono">{Number(split.previewBalance).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </Link>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 8, fontSize: 20 }}>Groups</h3>
          {groups.length === 0 ? <p className="muted">No groups yet.</p> : groups.slice(0, 4).map((group) => (
            <Link key={group.id} to={`/app/groups/${group.id}`} className="entity-row">
              <div className="person">
                <Avatar name={group.name} />
                <div>
                  <strong>{group.name}</strong>
                  <div className="muted caption">{group.sample ? "Sample data" : `${group.members.length} members`} · {group.expenses[0]?.description ?? "No expenses yet"}</div>
                </div>
              </div>
              <span className="muted caption">{group.expenses.length} expenses</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
