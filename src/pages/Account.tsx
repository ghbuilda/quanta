import { useState } from "react";
import { AddressLine, AmountField, Avatar, Banner, CopyButton } from "../components/ui";
import { DEFAULT_DISPLAY_NAME } from "../lib/anoma/account";
import { friendlyError } from "../lib/errors";
import { formatToken, formatUnits, parseUnits } from "../lib/money";
import { useQuanta } from "../state/QuantaProvider";

export function Account() {
  const {
    account, createDeviceAccount, createPasskey, setDisplayName, token, mode,
    liveBalance, previewBalance, setPreviewBalance, refreshBalance, balanceError,
  } = useQuanta();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewInput, setPreviewInput] = useState("1250");
  const [draftName, setDraftName] = useState(DEFAULT_DISPLAY_NAME);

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
        <p className="muted">Choose the name people will see, then keep a passkey or a key on this device.</p>
        {error ? <Banner tone="warn">{error}</Banner> : null}
        <div className="card stack" style={{ marginTop: 24 }}>
          <div className="field">
            <label htmlFor="display-name">Display name</label>
            <input
              id="display-name"
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              placeholder={DEFAULT_DISPLAY_NAME}
              autoComplete="nickname"
            />
          </div>
          <button className="btn btn-accent" disabled={busy} onClick={() => run(() => createPasskey(draftName))}>Create with a passkey</button>
          <button className="btn btn-ghost" disabled={busy} onClick={() => run(() => createDeviceAccount(draftName))}>Create on this device</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Account</h1>
          <p className="muted">Your display name is what other people see. Your keys stay on this device.</p>
        </div>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="person" style={{ marginBottom: 16 }}>
          <Avatar name={account.displayName} size={44} />
          <div>
            <strong>{account.displayName}</strong>
            <div className="muted">Share this name with your Pay Address.</div>
          </div>
        </div>
        <div className="field">
          <label htmlFor="account-display-name">Display name</label>
          <input
            id="account-display-name"
            value={account.displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            autoComplete="nickname"
          />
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
          <div className="row" style={{ justifyContent: "space-between" }}>
            <strong>{mode === "preview" ? "Preview balance" : "Live mode"}</strong>
            <span className="pill">{mode === "preview" ? "Preview" : "Live"}</span>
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
