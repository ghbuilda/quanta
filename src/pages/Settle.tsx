import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Avatar, Banner, PrivateBadge, Sheet } from "../components/ui";
import {
  buildSignedMultiTransfer,
  createPreviewResource,
  submitLiveTransfer,
  summarizePayload,
} from "../lib/anoma/transfer";
import { readShieldedBalance } from "../lib/anoma/balance";
import { friendlyError } from "../lib/errors";
import { decodeFragment, readHashParam } from "../lib/links";
import { formatToken, formatUnits } from "../lib/money";
import { readGroups, type GroupRecord } from "../lib/store";
import { useQuanta } from "../state/QuantaProvider";

type PersonalPayload = {
  groupId: string;
  groupName: string;
  member: { id: string; name: string; payAddress: string };
  outgoing: {
    from: string;
    to: string;
    amount: string;
    toName?: string;
    toAddress?: string;
  }[];
};

export function Settle() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { account, chain, token, mode, createDeviceAccount } = useQuanta();
  const [personal, setPersonal] = useState<PersonalPayload | null>(null);
  const [group, setGroup] = useState<GroupRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [paid, setPaid] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [receipt, setReceipt] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [feeLabel, setFeeLabel] = useState("Quoted when you sign");

  useEffect(() => {
    const fragment = readHashParam("d");
    const local = readGroups().find((item) => item.id === id) ?? null;
    setGroup(local);
    if (!fragment) {
      if (!local) setError("This settle-up link is missing its details.");
      return;
    }
    decodeFragment<PersonalPayload | GroupRecord>(fragment)
      .then((decoded) => {
        if ("outgoing" in decoded) setPersonal(decoded);
        else setGroup(decoded);
      })
      .catch(() => setError("This settle-up link could not be opened."));
  }, [id]);

  const personId = params.get("person");
  const outgoing = personal?.outgoing ?? [];
  const total = outgoing.reduce((sum, leg) => sum + BigInt(leg.amount), 0n);

  async function pay() {
    if (!account || !chain || !token) return;
    setBusy(true);
    setError(null);
    try {
      if (outgoing.length === 0) throw new Error("There is nothing to pay on this link.");
      let resources;
      if (mode === "preview") {
        resources = [await createPreviewResource(account.keyring, chain, token, total + 10n ** 16n)];
      } else {
        const live = await readShieldedBalance(account.keyring, chain, token);
        resources = live.resources;
      }
      const built = await buildSignedMultiTransfer({
        keyring: account.keyring,
        chain,
        token,
        resources,
        recipients: outgoing.map((leg) => ({
          payAddress: leg.toAddress ?? "",
          amount: BigInt(leg.amount),
          label: leg.toName,
        })),
        tryLiveFee: true,
      });
      const summary = summarizePayload(built.payload);
      if (!summary.signed) throw new Error("The payment could not be signed.");
      setFeeLabel(
        built.feeSource === "live"
          ? formatToken(built.fee, token.decimals, token.symbol)
          : "Quote unavailable right now",
      );
      if (mode === "live") {
        const result = await submitLiveTransfer(chain, built.payload);
        setTxHash(result.transactionHash ?? null);
      }
      setPaid(true);
      setConfirm(false);
      setReceipt(true);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section">
      <div className="wrap" style={{ maxWidth: 720 }}>
        <p className="eyebrow">Settle up</p>
        <h1>{personal?.groupName ?? group?.name ?? "Your share"}</h1>
        <div className="stack" style={{ marginTop: 16 }}>
          {error ? <Banner tone="warn">{error}</Banner> : null}
          {mode === "preview" ? (
            <Banner>Preview is on. This page will sign a real payment and settle it locally.</Banner>
          ) : null}
        </div>
        {!account ? (
          <div className="card stack" style={{ marginTop: 20 }}>
            <p>Create an account to pay your share privately.</p>
            <button className="btn btn-primary" onClick={() => void createDeviceAccount()}>
              Create on this device
            </button>
          </div>
        ) : null}
        {personal ? (
          <div className="card stack" style={{ marginTop: 20 }}>
            <div className="person">
              <Avatar name={personal.member.name} />
              <h3>{personal.member.name}</h3>
            </div>
            {outgoing.length === 0 ? (
              <p className="muted">You are settled. Nothing to pay.</p>
            ) : (
              outgoing.map((leg) => (
                <div className="list-item" key={`${leg.from}-${leg.to}`}>
                  <div className="person">
                    <Avatar name={leg.toName ?? "Member"} size={32} />
                    <span>Pay {leg.toName}</span>
                  </div>
                  <span className="mono">
                    {token ? formatToken(BigInt(leg.amount), token.decimals, token.symbol) : leg.amount}
                  </span>
                </div>
              ))
            )}
            {outgoing.length > 0 ? (
              <button
                className="btn btn-primary"
                disabled={busy || !account || paid}
                onClick={() => setConfirm(true)}
              >
                {paid ? "Paid" : "Review and pay"}
              </button>
            ) : null}
          </div>
        ) : group ? (
          <div className="card" style={{ marginTop: 20 }}>
            <p className="muted">
              This group link shows the shared tally. Open a personal settle-up link to pay only your share.
            </p>
            <p>{group.members.length} members · {group.expenses.length} expenses</p>
            {personId ? <p className="muted">Looking for {personId}</p> : null}
          </div>
        ) : null}
        <p style={{ marginTop: 18 }}>
          <Link to="/app/groups">Back to groups</Link>
        </p>
      </div>

      {confirm && token ? (
        <Sheet title="Confirm your share" onClose={() => setConfirm(false)}>
          <div className="row" style={{ marginBottom: 12 }}>
            <PrivateBadge />
            <span className="pill">{mode === "preview" ? "Preview" : "Live"}</span>
          </div>
          <div className="list">
            {outgoing.map((leg) => (
              <div className="list-item" key={`${leg.from}-${leg.to}`}>
                <span>Pay {leg.toName}</span>
                <span className="mono">{formatToken(BigInt(leg.amount), token.decimals, token.symbol)}</span>
              </div>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 14 }}>
            Fee: {feeLabel}
          </p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} disabled={busy} onClick={() => void pay()}>
            {busy ? "Signing…" : "Sign and pay"}
          </button>
        </Sheet>
      ) : null}

      {receipt && token ? (
        <Sheet title="Payment receipt" onClose={() => setReceipt(false)}>
          <div className="row">
            <PrivateBadge />
            <span className="pill">{mode === "preview" ? "Preview" : "Live"}</span>
          </div>
          <div className="receipt-total">
            {formatUnits(total, token.decimals)} {token.symbol}
          </div>
          <p className="muted">
            {mode === "preview"
              ? "No funds moved in Preview. The payment was signed on this device."
              : txHash
                ? `Live payment completed. ${txHash}`
                : "Live payment completed."}
          </p>
        </Sheet>
      ) : null}
    </section>
  );
}
