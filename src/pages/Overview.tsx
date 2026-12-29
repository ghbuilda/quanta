import { Link } from "react-router-dom";
import { Avatar, Banner } from "../components/ui";
import { formatUnits } from "../lib/money";
import { readActivity, readGroups, readSplits } from "../lib/store";
import { useQuanta } from "../state/QuantaProvider";
import { Account } from "./Account";

export function Overview() {
  const { account, accountLoading, sdkReady, sdkError, token, configWarning, mode, spendable } = useQuanta();
  const splits = readSplits();
  const groups = readGroups();
  const activity = readActivity();

  if (accountLoading || !sdkReady) {
    return <div className="stack"><div className="skel" /><div className="skel" /></div>;
  }

  if (!account) return <Account />;

  return (
    <div>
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
      {configWarning ? <Banner tone="warn">{configWarning}</Banner> : null}
      {mode === "preview" ? (
        <p className="muted" style={{ marginTop: 0 }}>Preview is on. Payments are signed here and no funds move.</p>
      ) : null}

      <div className="home-hero">
        <div className="card">
          <div className="muted">Available</div>
          <div className="balance-hero">
            {token ? `${formatUnits(spendable, token.decimals)} ${token.symbol}` : "—"}
          </div>
          <p className="muted" style={{ marginBottom: 0 }}>Private balance for this device.</p>
        </div>
        <div className="card stack">
          <strong>Start here</strong>
          <Link to="/app/splits/new" className="btn btn-primary">New split</Link>
          <Link to="/app/groups/new" className="btn btn-ghost">New group</Link>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h3 style={{ marginBottom: 12 }}>Recent activity</h3>
        {activity.length === 0 ? (
          <p className="muted">Receipts appear here after you sign a payment.</p>
        ) : (
          <div className="list">
            {activity.map((item) => (
              <div className="list-item" key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <div className="muted">{item.detail}</div>
                </div>
                <span className="mono">{item.amount}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Splits</h3>
          {splits.length === 0 ? <p className="muted">No splits yet.</p> : splits.slice(0, 4).map((split) => (
            <Link key={split.id} to={`/app/splits/${split.id}`} className="list-item" style={{ marginBottom: 8 }}>
              <div className="person"><Avatar name={split.name} /><strong>{split.name}</strong></div>
              <span className="muted">{split.members.length}</span>
            </Link>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>Groups</h3>
          {groups.length === 0 ? <p className="muted">No groups yet.</p> : groups.slice(0, 4).map((group) => (
            <Link key={group.id} to={`/app/groups/${group.id}`} className="list-item" style={{ marginBottom: 8 }}>
              <div className="person"><Avatar name={group.name} /><strong>{group.name}</strong></div>
              <span className="muted">{group.members.length}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
