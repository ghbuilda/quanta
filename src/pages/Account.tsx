import { useState } from "react";
import { AddressLine, Banner } from "../components/ui";
import { friendlyError } from "../lib/errors";
import { formatToken, parseUnits } from "../lib/money";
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
  const [previewInput, setPreviewInput] = useState("1250");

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
            <div className="muted">Pay Address</div>
            <AddressLine value={account.payAddress} />
            <p className="muted">Created with {account.kind === "passkey" ? "a passkey" : "a device key"}.</p>
          </div>
          <div className="card stack">
            <h3>Balance</h3>
            <p>
              Live shielded balance:{" "}
              <span className="mono">
                {token && liveBalance !== null
                  ? formatToken(liveBalance, token.decimals, token.symbol)
                  : "—"}
              </span>
            </p>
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
            <h3>Mode</h3>
            <div className="row">
              <button className={`btn ${mode === "preview" ? "btn-primary" : "btn-ghost"}`} onClick={() => setMode("preview")}>
                Preview
              </button>
              <button className={`btn ${mode === "live" ? "btn-primary" : "btn-ghost"}`} onClick={() => setMode("live")}>
                Live
              </button>
            </div>
            {mode === "preview" ? (
              <>
                <p className="muted">
                  Preview uses a local balance so you can rehearse a payout. It never shows a fake transaction hash.
                </p>
                <div className="row">
                  <input
                    className="field-input"
                    value={previewInput}
                    onChange={(event) => setPreviewInput(event.target.value)}
                    aria-label="Preview balance"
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
                </div>
                <p className="mono">
                  Current preview balance:{" "}
                  {token ? formatToken(previewBalance, token.decimals, token.symbol) : "—"}
                </p>
              </>
            ) : (
              <p className="muted">Live mode spends the shielded balance reported by the indexer.</p>
            )}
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
