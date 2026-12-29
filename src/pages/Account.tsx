import { useState } from "react";
import { AddressLine, AmountField, Avatar, Banner, CopyButton } from "../components/ui";
import { friendlyError } from "../lib/errors";
import { formatToken, formatUnits, parseUnits } from "../lib/money";
import { useQuanta } from "../state/QuantaProvider";

export function Account() {
  const {
    account, createDeviceAccount, createPasskey, token, mode, setMode,
    liveBalance, previewBalance, setPreviewBalance, refreshBalance, balanceError,
  } = useQuanta();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewInput, setPreviewInput] = useState("1250");

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try { await action(); } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  }

  if (!account) {
    return (
      <div style={{ maxWidth: 520, margin: "24px auto" }}>
        <div className="kicker">Welcome</div>
        <h1 style={{ fontSize: 40, margin: "12px 0" }}>Create your private account.</h1>
        <p className="muted">One step. A passkey, or a key kept on this device. Your Pay Address appears next.</p>
        {error ? <Banner tone="warn">{error}</Banner> : null}
        <div className="card stack" style={{ marginTop: 24 }}>
          <button className="btn btn-accent" disabled={busy} onClick={() => run(createPasskey)}>Create with a passkey</button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => run(createDeviceAccount)}>Create on this device</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Account</h1>
          <p className="muted">Your Pay Address is public. Your keys stay on this device.</p>
        </div>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="person" style={{ marginBottom: 16 }}>
          <Avatar name="You" size={44} />
          <div>
            <strong>Your Pay Address</strong>
            <div className="muted">Share this to get paid privately.</div>
          </div>
        </div>
        <AddressLine value={account.payAddress} />
        <div style={{ marginTop: 12 }}><CopyButton value={account.payAddress} label="Copy Pay Address" /></div>
      </div>
      <div className="grid-2">
        <div className="card stack">
          <div className="muted">Live balance</div>
          <div className="balance-hero">{token && liveBalance !== null ? formatUnits(liveBalance, token.decimals) : "—"}</div>
          {balanceError ? <Banner tone="warn">{balanceError}</Banner> : null}
          <p className="muted">Add funds from <a href="https://anomapay.app" target="_blank" rel="noreferrer">anomapay.app</a>, then refresh.</p>
          <button className="btn btn-ghost" onClick={() => void refreshBalance()}>Refresh</button>
        </div>
        <div className="card stack">
          <div className="row">
            <button className={`btn btn-small ${mode === "preview" ? "btn-primary" : "btn-ghost"}`} onClick={() => setMode("preview")}>Preview</button>
            <button className={`btn btn-small ${mode === "live" ? "btn-primary" : "btn-ghost"}`} onClick={() => setMode("live")}>Live</button>
          </div>
          {mode === "preview" ? (
            <>
              <AmountField label="Preview balance" value={previewInput} onChange={setPreviewInput} suffix={token?.symbol ?? "USDT"} hint="Used to rehearse a payout. No funds move." />
              <button className="btn btn-soft" onClick={() => token && setPreviewBalance(parseUnits(previewInput, token.decimals))}>Set preview balance</button>
              <p className="mono">{token ? formatToken(previewBalance, token.decimals, token.symbol) : "—"}</p>
            </>
          ) : (
            <p className="muted">Live mode spends the shielded balance reported by the indexer.</p>
          )}
        </div>
      </div>
    </div>
  );
}
