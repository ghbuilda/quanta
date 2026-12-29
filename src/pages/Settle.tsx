import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Avatar, Banner, PrivateBadge, Sheet, SigningPulse } from "../components/ui";
import { buildSignedMultiTransfer, createPreviewResource, submitLiveTransfer, summarizePayload } from "../lib/anoma/transfer";
import { readShieldedBalance } from "../lib/anoma/balance";
import { friendlyError } from "../lib/errors";
import { decodeFragment, readHashParam } from "../lib/links";
import { formatDisplay, formatDisplayToken, uid } from "../lib/money";
import { pushActivity, readGroups, type GroupRecord } from "../lib/store";
import { useQuanta } from "../state/QuantaProvider";

type PersonalPayload = {
  groupId: string;
  groupName: string;
  organizerName?: string;
  member: { id: string; name: string; payAddress: string };
  outgoing: { from: string; to: string; amount: string; toName?: string; toAddress?: string }[];
};

function visibleName(
  name: string | undefined,
  address: string | undefined,
  accountName: string | undefined,
  accountAddress: string | undefined,
  organizerName: string | undefined,
) {
  if (name && name !== "You") return name;
  if (accountName && accountAddress && address && address === accountAddress) return accountName;
  return organizerName || accountName || "Organizer";
}

export function Settle() {
  const { id } = useParams();
  const { account, chain, token, mode, createDeviceAccount } = useQuanta();
  const [personal, setPersonal] = useState<PersonalPayload | null>(null);
  const [group, setGroup] = useState<GroupRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [receipt, setReceipt] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);

  useEffect(() => {
    const fragment = readHashParam("d");
    const local = readGroups().find((item) => item.id === id) ?? null;
    setGroup(local);
    if (!fragment) {
      if (!local) setError("This settle-up link is missing its details.");
      return;
    }
    decodeFragment<PersonalPayload | GroupRecord>(fragment)
      .then((decoded) => { if ("outgoing" in decoded) setPersonal(decoded); else setGroup(decoded); })
      .catch(() => setError("This settle-up link could not be opened."));
  }, [id]);

  const outgoing = personal?.outgoing ?? [];
  const total = outgoing.reduce((sum, leg) => sum + BigInt(leg.amount), 0n);

  async function pay() {
    if (!account || !chain || !token) return;
    setBusy(true); setError(null);
    try {
      if (outgoing.length === 0) throw new Error("There is nothing to pay on this link.");
      const resources = mode === "preview"
        ? [await createPreviewResource(account.keyring, chain, token, total + 10n ** 16n)]
        : (await readShieldedBalance(account.keyring, chain, token)).resources;
      const built = await buildSignedMultiTransfer({
        keyring: account.keyring, chain, token, resources,
        recipients: outgoing.map((leg) => ({
          payAddress: leg.toAddress ?? "",
          amount: BigInt(leg.amount),
          label: visibleName(leg.toName, leg.toAddress, account.displayName, account.payAddress, personal?.organizerName),
        })),
        tryLiveFee: true,
      });
      if (!summarizePayload(built.payload).signed) throw new Error("The payment could not be signed.");
      if (mode === "live") setTxHash((await submitLiveTransfer(chain, built.payload)).transactionHash ?? null);
      setPaid(true); setConfirm(false); setReceipt(true);
      pushActivity({
        id: uid("act"), kind: "settle", title: personal?.groupName ?? "Settle up",
        amount: `${formatDisplay(total, token.decimals)} ${token.symbol}`,
        mode, at: Date.now(),
        detail: mode === "preview" ? "Signed in Preview. No funds moved." : "Live payment completed.",
      });
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  }

  return (
    <section className="settle-page">
      <div className="settle-shell">
        <div className="kicker">Settle up</div>
        <h1 style={{ fontSize: 52, margin: "12px 0 10px" }}>{personal?.groupName ?? group?.name ?? "Your share"}</h1>
        <p className="lede" style={{ fontSize: 18 }}>
          {mode === "preview" ? "Preview is on. This page signs the payment and settles it on this device." : "Pay your share privately. The rest of the table stays hidden."}
        </p>
        {error ? <Banner tone="warn">{error}</Banner> : null}
        {!account ? (
          <div className="settle-card stack">
            <p>Create an account to pay your share privately.</p>
            <button className="btn btn-accent btn-block" onClick={() => void createDeviceAccount()}>Create on this device</button>
          </div>
        ) : null}
        {personal ? (
          <div className="settle-card">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div className="person">
                <Avatar name={visibleName(personal.member.name, personal.member.payAddress, account?.displayName, account?.payAddress, personal.organizerName)} size={40} />
                <strong>{visibleName(personal.member.name, personal.member.payAddress, account?.displayName, account?.payAddress, personal.organizerName)}</strong>
              </div>
              <PrivateBadge />
            </div>
            {outgoing.length === 0 ? (
              <>
                <div className="settle-amount">Settled</div>
                <p className="muted">Nothing to pay on this link. Your share of the trip is already clear.</p>
              </>
            ) : (
              <>
                <div className="settle-amount">{token ? formatDisplay(total, token.decimals) : "—"}</div>
                <div className="muted caption" style={{ marginBottom: 8 }}>{token?.symbol ?? "USDT"} to settle</div>
              </>
            )}
            {outgoing.map((leg) => {
              const payee = visibleName(leg.toName, leg.toAddress, account?.displayName, account?.payAddress, personal.organizerName);
              return (
              <div className="settle-pay" key={`${leg.from}-${leg.to}`}>
                <div className="person"><Avatar name={payee} size={32} /><span>Pay {payee}</span></div>
                <span className="mono">{token ? formatDisplayToken(BigInt(leg.amount), token.decimals, token.symbol) : leg.amount}</span>
              </div>
              );
            })}
            {outgoing.length > 0 ? (
              <button className="btn btn-accent btn-block" style={{ marginTop: 16 }} disabled={busy || !account || paid} onClick={() => setConfirm(true)}>
                {paid ? "Paid" : "Pay privately"}
              </button>
            ) : null}
          </div>
        ) : group ? (
          <div className="settle-card">
            <p className="muted">This group link shows the shared tally. Open a personal link to pay only your share.</p>
          </div>
        ) : null}
        <p className="caption muted" style={{ marginTop: 18 }}>
          Only this link can open your share. The rest of the table stays private.
        </p>
        <p className="caption muted" style={{ marginTop: 8 }}>
          <Link to="/">Back to Quanta</Link>
        </p>
      </div>

      {confirm && token ? (
        <Sheet title={busy ? "Signing" : "Confirm your share"} onClose={() => !busy && setConfirm(false)}>
          {busy ? <SigningPulse label="Signing your private payment" /> : (
            <>
              <div className="row" style={{ marginBottom: 12 }}><PrivateBadge /><span className="pill">{mode === "preview" ? "Preview" : "Live"}</span></div>
              <div className="receipt-total">{formatDisplay(total, token.decimals)} {token.symbol}</div>
              {outgoing.map((leg) => (
                <div className="list-item" key={`${leg.from}-${leg.to}`} style={{ marginBottom: 8 }}>
                  <span>Pay {visibleName(leg.toName, leg.toAddress, account?.displayName, account?.payAddress, personal?.organizerName)}</span>
                  <span className="mono">{formatDisplayToken(BigInt(leg.amount), token.decimals, token.symbol)}</span>
                </div>
              ))}
              <button className="btn btn-accent btn-block" style={{ marginTop: 16 }} disabled={busy} onClick={() => void pay()}>Sign and pay</button>
            </>
          )}
        </Sheet>
      ) : null}

      {receipt && token ? (
        <Sheet title="Payment receipt" onClose={() => setReceipt(false)}>
          <div className="receipt-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 12.5 10 17l9-10" /></svg>
          </div>
          <div className="row"><PrivateBadge /><span className="pill">{mode === "preview" ? "Preview" : "Live"}</span></div>
          <div className="receipt-total">{formatDisplay(total, token.decimals)} {token.symbol}</div>
          <div className="receipt-note">{mode === "preview" ? "No funds moved in Preview. The payment was signed on this device." : txHash ? `Live payment completed. ${txHash}` : "Live payment completed."}</div>
        </Sheet>
      ) : null}
    </section>
  );
}
