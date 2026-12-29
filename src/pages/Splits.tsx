import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fromUserKeyringJson, isValidPayAddress } from "@anomaorg/anoma-app-sdk";
import {
  AddressLine, AmountField, Avatar, Banner, EmptyState, MEMBER_TONES, PrivateBadge, Sheet, SigningPulse, SplitBar, SplitRing,
} from "../components/ui";
import { createEphemeralPayAddress } from "../lib/anoma/account";
import { readShieldedBalance } from "../lib/anoma/balance";
import { buildSignedMultiTransfer, createPreviewResource, submitLiveTransfer, summarizePayload } from "../lib/anoma/transfer";
import { friendlyError } from "../lib/errors";
import { encodeFragment } from "../lib/links";
import { formatDisplay, formatDisplayToken, parseUnits, uid } from "../lib/money";
import { allocateSplit, type AllocatedShare, type SplitMemberInput } from "../lib/splitMath";
import { pushActivity, readSplits, upsertSplit, type Mode, type SplitRecord } from "../lib/store";
import { useQuanta } from "../state/QuantaProvider";

function emptyMember(): SplitMemberInput {
  return { id: uid("m"), name: "", payAddress: "", kind: "percent", value: "" };
}

type Receipt = {
  mode: Mode;
  fee: bigint;
  feeSource: "live" | "unavailable";
  shares: AllocatedShare[];
  txHash?: string | null;
};

function addressState(value: string): "empty" | "ok" | "bad" {
  if (!value) return "empty";
  return isValidPayAddress(value) ? "ok" : "bad";
}

function AddressStatus({
  state,
  invited,
  onInvite,
}: {
  state: "empty" | "ok" | "bad";
  invited: boolean;
  onInvite: () => void;
}) {
  if (state === "ok") {
    return (
      <span className="addr-state ok" title="Valid Pay Address">
        <span className="addr-check" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M5 12.5 10 17l9-10" /></svg>
        </span>
        Valid
      </span>
    );
  }
  if (state === "bad") return <span className="addr-state bad">Check address</span>;
  return (
    <button type="button" className={`btn btn-ghost btn-small invite-later ${invited ? "btn-soft" : ""}`} onClick={onInvite}>
      {invited ? "Invited later" : "Invite later"}
    </button>
  );
}

export function Splits() {
  const splits = readSplits();
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Splits</h1>
          <p className="muted">Collect once, then pay every member together.</p>
        </div>
        <Link to="/app/splits/new" className="btn btn-primary">New split</Link>
      </div>
      {splits.length === 0 ? (
        <EmptyState title="No splits yet" body="Create a split for a studio, a drop, or a shared invoice." action={<Link to="/app/splits/new" className="btn btn-primary">Create a split</Link>} />
      ) : (
        <div className="list">
          {splits.map((split) => (
            <Link key={split.id} to={`/app/splits/${split.id}`} className="list-item">
              <div className="person">
                <Avatar name={split.name} />
                <div>
                  <strong>{split.name}</strong>
                  <div className="muted caption">{split.sample ? "Sample data · " : ""}{split.members.length} members</div>
                </div>
              </div>
              <span className="mono">{Number(split.previewBalance).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SplitEditor() {
  const navigate = useNavigate();
  const { account, token } = useQuanta();
  const [name, setName] = useState("Studio payout");
  const [note, setNote] = useState("March revenue");
  const [pot, setPot] = useState("1250");
  const [members, setMembers] = useState<SplitMemberInput[]>([
    { ...emptyMember(), name: "Maya", value: "40" },
    { ...emptyMember(), name: "Ken", value: "35" },
    { ...emptyMember(), name: "Rio", value: "25" },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [invited, setInvited] = useState<Record<string, boolean>>({});

  function update(id: string, patch: Partial<SplitMemberInput>) {
    setMembers((current) => current.map((member) => (member.id === id ? { ...member, ...patch } : member)));
  }

  async function pasteAddress(id: string) {
    try {
      const text = (await navigator.clipboard.readText()).trim();
      update(id, { payAddress: text });
    } catch {
      setError("Clipboard access was blocked. Paste the address into the field.");
    }
  }

  async function save() {
    try {
      if (!account) throw new Error("Create an account first.");
      const ready = [...members];
      for (let i = 0; i < ready.length; i += 1) {
        if (!ready[i].payAddress) {
          const created = await createEphemeralPayAddress();
          ready[i] = { ...ready[i], payAddress: created.payAddress };
        }
      }
      if (ready.some((member) => !member.name || !isValidPayAddress(member.payAddress))) {
        throw new Error("Each member needs a name and a valid Pay Address.");
      }
      if (Math.abs(totalPct - 100) > 0.001) throw new Error("Percentages must add up to 100.");
      const collector = await createEphemeralPayAddress();
      const split: SplitRecord = {
        id: uid("split"), name, note, createdAt: Date.now(),
        collectorPayAddress: collector.payAddress, collectorKeyring: collector.keyring,
        members: ready, previewBalance: pot.replace(/,/g, "") || "1250",
      };
      upsertSplit(split);
      navigate(`/app/splits/${split.id}`);
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  const totalPct = members.reduce((sum, member) => sum + (Number(member.value) || 0), 0);
  const potNumber = Number(pot.replace(/,/g, "")) || 0;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>New split</h1>
          <p className="muted">One row per member. Remainders stay exact to the last unit.</p>
        </div>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      <div className="builder">
        <div>
          <div className="grid-2">
            <div className="field"><label>Name</label><input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div className="field"><label>Note</label><input value={note} onChange={(e) => setNote(e.target.value)} /></div>
          </div>
          <AmountField label="Amount to split" value={pot} onChange={setPot} suffix={token?.symbol ?? "USDT"} hint="Used for the live amounts beside each share." />
          <div style={{ height: 16 }} />
          {members.map((member, index) => {
            const pct = Number(member.value) || 0;
            const state = addressState(member.payAddress);
            const amount = ((pct / 100) * potNumber).toFixed(2);
            return (
              <div className="member-row" key={member.id}>
                <Avatar name={member.name || "Member"} size={40} tone={MEMBER_TONES[index % MEMBER_TONES.length]} />
                <input className="inline-input" value={member.name} onChange={(e) => update(member.id, { name: e.target.value })} aria-label="Member name" placeholder="Name" />
                <div className="stepper">
                  <button type="button" onClick={() => update(member.id, { value: String(Math.max(0, pct - 1)) })} aria-label="Decrease share">−</button>
                  <input value={member.value} onChange={(e) => update(member.id, { value: e.target.value.replace(/[^\d.]/g, "") })} aria-label={`${member.name} percent`} />
                  <button type="button" onClick={() => update(member.id, { value: String(pct + 1) })} aria-label="Increase share">+</button>
                </div>
                <span className="live-amt">{amount}</span>
                <div className="addr-field">
                  <input
                    className="plain-input"
                    placeholder="Pay Address"
                    value={member.payAddress}
                    onChange={(e) => update(member.id, { payAddress: e.target.value.trim() })}
                    aria-invalid={state === "bad"}
                  />
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => void pasteAddress(member.id)}>Paste</button>
                  <AddressStatus
                    state={state}
                    invited={Boolean(invited[member.id])}
                    onInvite={() => setInvited((current) => ({ ...current, [member.id]: true }))}
                  />
                </div>
              </div>
            );
          })}
          <button className="btn btn-ghost" onClick={() => setMembers((current) => [...current, emptyMember()])}>Add member</button>
        </div>
        <div className="card builder-side">
          <SplitRing
            totalLabel={`${totalPct}%`}
            parts={members.map((member, index) => ({ id: member.id, weight: Number(member.value) || 0, tone: MEMBER_TONES[index % MEMBER_TONES.length] }))}
          />
          <div>
            {members.map((member, index) => (
              <div className="legend-row" key={member.id}>
                <span className="person">
                  <span className="swatch" style={{ background: MEMBER_TONES[index % MEMBER_TONES.length] }} />
                  <Avatar name={member.name || "Member"} size={28} tone={MEMBER_TONES[index % MEMBER_TONES.length]} />
                  <strong>{member.name || "Member"}</strong>
                </span>
                <span className="mono">{(((Number(member.value) || 0) / 100) * potNumber).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="sticky-bar">
        <span className={totalPct === 100 ? "check-ok" : "check-bad"}>
          {totalPct === 100 ? "Shares add up to 100%." : `Shares currently add up to ${totalPct}%.`}
        </span>
        <button className="btn btn-accent" disabled={totalPct !== 100} onClick={() => void save()}>Save split</button>
      </div>
    </div>
  );
}

export function SplitDetail() {
  const { id } = useParams();
  const { chain, token, mode, account } = useQuanta();
  const [split, setSplit] = useState(() => readSplits().find((item) => item.id === id) ?? null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [collectLink, setCollectLink] = useState<string | null>(null);
  const [balanceInput, setBalanceInput] = useState(split?.previewBalance ?? "1250");
  const [review, setReview] = useState<Receipt | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [signing, setSigning] = useState(false);

  const previewAmount = useMemo(() => {
    if (!token) return 0n;
    try { return parseUnits(balanceInput || "0", token.decimals); } catch { return 0n; }
  }, [balanceInput, token]);

  if (!split) {
    return <EmptyState title="Split not found" body="This split is not saved on this device." action={<Link to="/app/splits" className="btn btn-ghost">Back</Link>} />;
  }

  async function makeLink() {
    if (!split) return;
    const fragment = await encodeFragment({
      id: split.id, name: split.name, note: split.note,
      collectorPayAddress: split.collectorPayAddress,
      members: split.members.map((member) => ({ name: member.name })),
    });
    setCollectLink(`${window.location.origin}/collect/${split.id}#d=${fragment}`);
  }

  async function prepareReview() {
    if (!split || !chain || !token || !account) return;
    setBusy(true); setError(null);
    try {
      const collector = fromUserKeyringJson(split.collectorKeyring);
      let total: bigint;
      let resources;
      if (mode === "preview") {
        total = previewAmount;
        if (total <= 0n) throw new Error("Add a collector balance first.");
        resources = [await createPreviewResource(collector, chain, token, total)];
      } else {
        const live = await readShieldedBalance(collector, chain, token);
        resources = live.resources; total = live.amount;
        if (total <= 0n) throw new Error("The collector has no shielded balance yet.");
      }
      const shares = allocateSplit(total, split.members, token.decimals, parseUnits);
      const built = await buildSignedMultiTransfer({
        keyring: collector, chain, token, resources,
        recipients: shares.map((share) => ({ payAddress: share.payAddress, amount: share.amount, label: share.name })),
        tryLiveFee: true,
      });
      setReview({ mode, fee: built.fee, feeSource: built.feeSource, shares });
      const next = { ...split, previewBalance: balanceInput.replace(/,/g, "") };
      upsertSplit(next); setSplit(next);
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  }

  async function confirmPay() {
    if (!split || !chain || !token || !review) return;
    setBusy(true); setSigning(true); setError(null);
    try {
      const collector = fromUserKeyringJson(split.collectorKeyring);
      const total = review.shares.reduce((sum, share) => sum + share.amount, 0n);
      const resources = mode === "preview"
        ? [await createPreviewResource(collector, chain, token, total)]
        : (await readShieldedBalance(collector, chain, token)).resources;
      const built = await buildSignedMultiTransfer({
        keyring: collector, chain, token, resources,
        recipients: review.shares.map((share) => ({ payAddress: share.payAddress, amount: share.amount, label: share.name })),
        tryLiveFee: true,
      });
      if (!summarizePayload(built.payload).signed) throw new Error("The payment could not be signed.");
      let txHash: string | null | undefined;
      if (mode === "live") txHash = (await submitLiveTransfer(chain, built.payload)).transactionHash;
      const nextReceipt = { mode, fee: built.fee, feeSource: built.feeSource, shares: review.shares, txHash };
      setReceipt(nextReceipt); setReview(null);
      pushActivity({
        id: uid("act"), kind: "split", title: split.name,
        amount: `${formatDisplay(total, token.decimals)} ${token.symbol}`,
        mode, at: Date.now(),
        detail: mode === "preview" ? "Signed in Preview. No funds moved." : "Live payment completed.",
      });
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); setSigning(false); }
  }

  const previewTotal = token ? previewAmount : 0n;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{split.name}</h1>
          <p className="muted">{split.sample ? "Sample data · " : ""}{split.note}</p>
        </div>
        <Link to="/app/visibility" className="btn btn-ghost">Who sees what</Link>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      <div className="grid-2">
        <div className="card stack">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h3>Collector</h3>
            <PrivateBadge />
          </div>
          <AddressLine value={split.collectorPayAddress} />
          <button className="btn btn-ghost" onClick={() => void makeLink()}>Create collection link</button>
          {collectLink ? (
            <div className="stack">
              <div className="addr">{collectLink}</div>
              <button className="btn btn-soft btn-small" onClick={() => navigator.clipboard.writeText(collectLink)}>Copy link</button>
            </div>
          ) : null}
        </div>
        <div className="card stack">
          {mode === "preview" ? (
            <AmountField label="Ready to split" value={balanceInput} onChange={setBalanceInput} suffix={token?.symbol ?? "USDT"} hint="Preview balance. No real funds are involved." />
          ) : (
            <p className="muted">Live mode reads the collector’s shielded balance.</p>
          )}
          <button className="btn btn-accent" disabled={busy} onClick={() => void prepareReview()}>{busy && !signing ? "Preparing…" : "Review and pay"}</button>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <h3>Shares</h3>
          {token ? <span className="mono">{formatDisplay(previewTotal, token.decimals)} {token.symbol}</span> : null}
        </div>
        <SplitBar parts={split.members.map((member) => ({ id: member.id, weight: Number(member.value) || 0 }))} />
        <div className="list" style={{ marginTop: 16 }}>
          {split.members.map((member, index) => (
            <div className="list-item" key={member.id}>
              <div className="person">
                <Avatar name={member.name} tone={MEMBER_TONES[index % MEMBER_TONES.length]} />
                <div><strong>{member.name}</strong><div className="muted caption">{member.value}%</div></div>
              </div>
              <AddressLine value={member.payAddress} />
            </div>
          ))}
        </div>
      </div>

      {review && token ? (
        <Sheet title={signing ? "Signing" : "Confirm this payout"} onClose={() => !signing && setReview(null)}>
          {signing ? <SigningPulse label="Signing the private payout" /> : (
            <>
              <div className="row" style={{ marginBottom: 12 }}><PrivateBadge /><span className="pill">{review.mode === "preview" ? "Preview" : "Live"}</span></div>
              <div className="receipt-total">{formatDisplay(review.shares.reduce((sum, share) => sum + share.amount, 0n), token.decimals)} {token.symbol}</div>
              <div className="list">
                {review.shares.map((share, index) => (
                  <div className="list-item" key={share.id}>
                    <div className="person"><Avatar name={share.name} tone={MEMBER_TONES[index % MEMBER_TONES.length]} /><strong>{share.name}</strong></div>
                    <span className="mono">{formatDisplayToken(share.amount, token.decimals, token.symbol)}</span>
                  </div>
                ))}
              </div>
              <p className="muted caption" style={{ margin: "12px 0" }}>Fee: {review.feeSource === "live" ? formatDisplayToken(review.fee, token.decimals, token.symbol) : "Quote unavailable. Preview still signs on this device."}</p>
              <button className="btn btn-accent btn-block" disabled={busy} onClick={() => void confirmPay()}>Sign and pay</button>
            </>
          )}
        </Sheet>
      ) : null}

      {receipt && token ? (
        <Sheet title="Payment receipt" onClose={() => setReceipt(null)} wide>
          <div className="receipt-mark" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M5 12.5 10 17l9-10" /></svg>
          </div>
          <div className="row"><PrivateBadge /><span className="pill">{receipt.mode === "preview" ? "Preview" : "Live"}</span></div>
          <div className="receipt-total">{formatDisplay(receipt.shares.reduce((sum, share) => sum + share.amount, 0n), token.decimals)} {token.symbol}</div>
          <div className="list">
            {receipt.shares.map((share, index) => (
              <div className="list-item" key={share.id}>
                <div className="person"><Avatar name={share.name} tone={MEMBER_TONES[index % MEMBER_TONES.length]} /><strong>{share.name}</strong></div>
                <span className="mono">{formatDisplayToken(share.amount, token.decimals, token.symbol)}</span>
              </div>
            ))}
          </div>
          <div className="receipt-note">
            {receipt.mode === "preview" ? "No funds moved in Preview. The payment was signed on this device." : receipt.txHash ? `Live payment completed. ${receipt.txHash}` : "Live payment completed."}
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
