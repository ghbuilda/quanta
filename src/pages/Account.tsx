import { useState } from "react";
import { AddressLine, AmountField, Avatar, Banner } from "../components/ui";
import { friendlyError } from "../lib/errors";
import { formatToken, formatUnits, parseUnits } from "../lib/money";
import { useQuanta } from "../state/QuantaProvider";

export function Account() {
  const {
    account,
    createDeviceAccount,
    createPasskey,
    token,
    mode,
    setMode,
    liveBalance,
    previewBalance,
    setPreviewBalance,
    refreshBalance,
    balanceError,
    configSource,
    chain,
  } = useQuanta();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewInput, setPreviewInput] = useState("1,250");

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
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
      {!account ? (
        <div className="card stack">
          <h3>Create your Quanta account</h3>
          <p className="muted">
            A passkey is the easiest way back in. You can also keep a key on this device.
          </p>
          <div className="row">
            <button className="btn btn-primary" disabled={busy} onClick={() => run(createPasskey)}>
              Create with a passkey
            </button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => run(createDeviceAccount)}>
              Create on this device
            </button>
          </div>
        </div>
      ) : (
        <div className="stack">
          <div className="card">
            <div className="person" style={{ marginBottom: 14 }}>
              <Avatar name="You" size={44} />
              <div>
                <strong>Your Pay Address</strong>
                <div className="muted">Created with {account.kind === "passkey" ? "a passkey" : "a device key"}.</div>
              </div>
            </div>
            <AddressLine value={account.payAddress} />
          </div>
          <div className="grid-2">
            <div className="card stack">
              <div className="muted">Live shielded balance</div>
              <div className="balance-hero">
                {token && liveBalance !== null ? formatUnits(liveBalance, token.decimals) : "—"}
                <span className="muted" style={{ fontSize: 16, marginLeft: 8 }}>
                  {token?.symbol ?? "USDT"}
                </span>
              </div>
              {balanceError ? <Banner tone="warn">{balanceError}</Banner> : null}
              <p className="muted">
                To add funds, send USDT from{" "}
                <a href="https://anomapay.app" target="_blank" rel="noreferrer">
                  anomapay.app
                </a>{" "}
                to this Pay Address, then refresh.
              </p>
              <button className="btn btn-ghost" onClick={() => void refreshBalance()}>
                Refresh live balance
              </button>
            </div>
            <div className="card stack">
              <div className="muted">Mode</div>
              <div className="mode-switch">
                <button className={`btn btn-small ${mode === "preview" ? "btn-primary" : "btn-ghost"}`} onClick={() => setMode("preview")}>
                  Preview
                </button>
                <button className={`btn btn-small ${mode === "live" ? "btn-primary" : "btn-ghost"}`} onClick={() => setMode("live")}>
                  Live
                </button>
              </div>
              {mode === "preview" ? (
                <>
                  <AmountField
                    label="Preview balance"
                    value={previewInput}
                    onChange={setPreviewInput}
                    suffix={token?.symbol ?? "USDT"}
                    hint="Used to rehearse a payout. No funds move."
                  />
                  <button
                    className="btn btn-soft"
                    onClick={() => {
                      if (!token) return;
                      setPreviewBalance(parseUnits(previewInput, token.decimals));
                    }}
                  >
                    Set preview balance
                  </button>
                  <p className="mono">
                    Current preview balance:{" "}
                    {token ? formatToken(previewBalance, token.decimals, token.symbol) : "—"}
                  </p>
                </>
              ) : (
                <p className="muted">Live mode spends the shielded balance reported by the indexer.</p>
              )}
            </div>
          </div>
          <p className="muted">
            Network: {chain?.networkName ?? "BNB Smart Chain"} ·{" "}
            {configSource === "live" ? "live configuration" : "last known configuration"}
          </p>
        </div>
      )}
    </div>
  );
}
