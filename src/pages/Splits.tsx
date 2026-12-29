import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fromUserKeyringJson, isValidPayAddress } from "@anomaorg/anoma-app-sdk";
import {
  AddressLine,
  AmountField,
  Avatar,
  Banner,
  EmptyState,
  PrivateBadge,
  Sheet,
  SplitBar,
} from "../components/ui";
import { createEphemeralPayAddress } from "../lib/anoma/account";
import { readShieldedBalance } from "../lib/anoma/balance";
import {
  buildSignedMultiTransfer,
  createPreviewResource,
  submitLiveTransfer,
  summarizePayload,
} from "../lib/anoma/transfer";
import { friendlyError } from "../lib/errors";
import { encodeFragment } from "../lib/links";
import { formatToken, formatUnits, parseUnits, uid } from "../lib/money";
import { allocateSplit, type AllocatedShare, type SplitMemberInput } from "../lib/splitMath";
import { readSplits, upsertSplit, type Mode, type SplitRecord } from "../lib/store";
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

export function Splits() {
  const splits = readSplits();
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Revenue splits</h1>
          <p className="muted">Collect once, then pay every member in a single private transfer.</p>
        </div>
        <Link to="/app/splits/new" className="btn btn-primary">
          New split
        </Link>
      </div>
      {splits.length === 0 ? (
        <EmptyState
          title="No splits yet"
          body="Create a split for a studio, a drop, or a shared invoice."
          action={
            <Link to="/app/splits/new" className="btn btn-primary">
              Create a split
            </Link>
          }
        />
      ) : (
        <div className="list">
          {splits.map((split) => (
            <Link key={split.id} to={`/app/splits/${split.id}`} className="list-item">
              <div className="person">
                <Avatar name={split.name} />
                <div>
                  <strong>{split.name}</strong>
                  <div className="muted">{split.members.length} members</div>
                </div>
              </div>
              <span className="muted">Open</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function SplitEditor() {
  const navigate = useNavigate();
  const { account } = useQuanta();
  const [name, setName] = useState("Studio payout");
  const [note, setNote] = useState("March revenue");
  const [members, setMembers] = useState<SplitMemberInput[]>([
    { ...emptyMember(), name: "Maya", value: "40" },
    { ...emptyMember(), name: "Ken", value: "35" },
    { ...emptyMember(), name: "Rio", value: "25" },
  ]);
  const [error, setError] = useState<string | null>(null);

  function update(id: string, patch: Partial<SplitMemberInput>) {
    setMembers((current) => current.map((member) => (member.id === id ? { ...member, ...patch } : member)));
  }

  async function fillAddress(id: string) {
    const created = await createEphemeralPayAddress();
    update(id, { payAddress: created.payAddress });
  }

  async function save() {
    try {
      if (!account) throw new Error("Create an account first.");
      const readyMembers = [...members];
      for (let i = 0; i < readyMembers.length; i += 1) {
        if (!readyMembers[i].payAddress) {
          const created = await createEphemeralPayAddress();
          readyMembers[i] = { ...readyMembers[i], payAddress: created.payAddress };
        }
      }
      if (readyMembers.some((member) => !member.name || !isValidPayAddress(member.payAddress))) {
        throw new Error("Each member needs a name and a valid Pay Address.");
      }
      const collector = await createEphemeralPayAddress();
      const split: SplitRecord = {
        id: uid("split"),
        name,
        note,
        createdAt: Date.now(),
        collectorPayAddress: collector.payAddress,
        collectorKeyring: collector.keyring,
        members: readyMembers,
        previewBalance: "1250",
      };
      upsertSplit(split);
      navigate(`/app/splits/${split.id}`);
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>New split</h1>
          <p className="muted">Percentages must add up to 100. Remainders stay exact to the last unit.</p>
        </div>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      <div className="card">
        <div className="field">
          <label>Name</label>
          <input value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="field">
          <label>Note</label>
          <input value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
        <SplitBar
          parts={members.map((member) => ({
            id: member.id,
            label: member.name,
            weight: Number(member.value) || 0,
          }))}
        />
        {members.map((member) => (
          <div className="member-editor" key={member.id}>
            <div className="person">
              <Avatar name={member.name || "Member"} size={32} />
              <input
                placeholder="Name"
                value={member.name}
                onChange={(event) => update(member.id, { name: event.target.value })}
              />
            </div>
            <input
              placeholder="Pay Address"
              value={member.payAddress}
              onChange={(event) => update(member.id, { payAddress: event.target.value })}
            />
            <select
              value={member.kind}
              onChange={(event) =>
                update(member.id, { kind: event.target.value as SplitMemberInput["kind"] })
              }
            >
              <option value="percent">%</option>
              <option value="fixed">Fixed</option>
            </select>
            <input
              placeholder={member.kind === "percent" ? "40" : "100"}
              value={member.value}
              onChange={(event) => update(member.id, { value: event.target.value })}
            />
            <button type="button" className="btn btn-ghost btn-small" onClick={() => void fillAddress(member.id)}>
              New address
            </button>
          </div>
        ))}
        <div className="row">
          <button className="btn btn-ghost" onClick={() => setMembers((current) => [...current, emptyMember()])}>
            Add member
          </button>
          <button className="btn btn-primary" onClick={() => void save()}>
            Save split
          </button>
        </div>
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
  const [balanceInput, setBalanceInput] = useState(split?.previewBalance ?? "1,250");
  const [review, setReview] = useState<Receipt | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const previewAmount = useMemo(() => {
    if (!token) return 0n;
    try {
      return parseUnits(balanceInput || "0", token.decimals);
    } catch {
      return 0n;
    }
  }, [balanceInput, token]);

  if (!split) {
    return (
      <EmptyState
        title="Split not found"
        body="This split is not saved on this device."
        action={
          <Link to="/app/splits" className="btn btn-ghost">
            Back to splits
          </Link>
        }
      />
    );
  }

  async function makeLink() {
    if (!split) return;
    const fragment = await encodeFragment({
      id: split.id,
      name: split.name,
      note: split.note,
      collectorPayAddress: split.collectorPayAddress,
      members: split.members.map((member) => ({ name: member.name })),
    });
    const url = `${window.location.origin}/collect/${split.id}#d=${fragment}`;
    setCollectLink(url);
  }

  async function prepareReview() {
    if (!split || !chain || !token || !account) return;
    setBusy(true);
    setError(null);
    try {
      const collector = fromUserKeyringJson(split.collectorKeyring);
      let total;
      let resources;
      if (mode === "preview") {
        total = previewAmount;
        if (total <= 0n) throw new Error("Add a collector balance first.");
        resources = [await createPreviewResource(collector, chain, token, total)];
      } else {
        const live = await readShieldedBalance(collector, chain, token);
        resources = live.resources;
        total = live.amount;
        if (total <= 0n) throw new Error("The collector has no shielded balance yet.");
      }
      const shares = allocateSplit(total, split.members, token.decimals, parseUnits);
      const built = await buildSignedMultiTransfer({
        keyring: collector,
        chain,
        token,
        resources,
        recipients: shares.map((share) => ({
          payAddress: share.payAddress,
          amount: share.amount,
          label: share.name,
        })),
        tryLiveFee: true,
      });
      setReview({
        mode,
        fee: built.fee,
        feeSource: built.feeSource,
        shares,
      });
      const next = { ...split, previewBalance: balanceInput.replace(/,/g, "") };
      upsertSplit(next);
      setSplit(next);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  }

  async function confirmPay() {
    if (!split || !chain || !token || !review) return;
    setBusy(true);
    setError(null);
    try {
      const collector = fromUserKeyringJson(split.collectorKeyring);
      const total = review.shares.reduce((sum, share) => sum + share.amount, 0n);
      const resources =
        mode === "preview"
          ? [await createPreviewResource(collector, chain, token, total)]
          : (await readShieldedBalance(collector, chain, token)).resources;
      const built = await buildSignedMultiTransfer({
        keyring: collector,
        chain,
        token,
        resources,
        recipients: review.shares.map((share) => ({
          payAddress: share.payAddress,
          amount: share.amount,
          label: share.name,
        })),
        tryLiveFee: true,
      });
      const summary = summarizePayload(built.payload);
      if (!summary.signed) throw new Error("The payment could not be signed.");

      let txHash: string | null | undefined;
      if (mode === "live") {
        const result = await submitLiveTransfer(chain, built.payload);
        txHash = result.transactionHash;
      }

      setReceipt({
        mode,
        fee: built.fee,
        feeSource: built.feeSource,
        shares: review.shares,
        txHash,
      });
      setReview(null);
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
          <h1>{split.name}</h1>
          <p className="muted">{split.note}</p>
        </div>
        <Link to="/app/visibility" className="btn btn-ghost">
          Who sees what
        </Link>
      </div>
      {error ? <Banner tone="warn">{error}</Banner> : null}
      <div className="grid-2">
        <div className="card stack">
          <h3>Collector</h3>
          <AddressLine value={split.collectorPayAddress} />
          <p className="muted">
            Share this address, or the collection link, so incoming payments stay with the split.
          </p>
          <button className="btn btn-ghost" onClick={() => void makeLink()}>
            Create collection link
          </button>
          {collectLink ? (
            <div className="stack">
              <div className="addr">{collectLink}</div>
              <button
                className="btn btn-soft btn-small"
                onClick={() => navigator.clipboard.writeText(collectLink)}
              >
                Copy link
              </button>
            </div>
          ) : null}
        </div>
        <div className="card stack">
          <h3>Collector balance</h3>
          {mode === "preview" ? (
            <AmountField
              label="Ready to split"
              value={balanceInput}
              onChange={setBalanceInput}
              suffix={token?.symbol ?? "USDT"}
              hint="Preview balance. No real funds are involved."
            />
          ) : (
            <p className="muted">Live mode reads the collector’s shielded balance from the indexer.</p>
          )}
          <button className="btn btn-primary" disabled={busy} onClick={() => void prepareReview()}>
            {busy ? "Preparing…" : "Review and pay members"}
          </button>
        </div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Members</h3>
        <SplitBar
          parts={split.members.map((member) => ({
            id: member.id,
            label: member.name,
            weight: Number(member.value) || 0,
          }))}
        />
        <div className="list">
          {split.members.map((member) => (
            <div className="list-item" key={member.id}>
              <div className="person">
                <Avatar name={member.name} />
                <div>
                  <strong>{member.name}</strong>
                  <div className="muted">
                    {member.kind === "percent" ? `${member.value}%` : member.value}
                  </div>
                </div>
              </div>
              <AddressLine value={member.payAddress} />
            </div>
          ))}
        </div>
      </div>

      {review && token ? (
        <Sheet title="Confirm this payout" onClose={() => setReview(null)}>
          <div className="row" style={{ marginBottom: 12 }}>
            <PrivateBadge />
            <span className="pill">{review.mode === "preview" ? "Preview" : "Live"}</span>
          </div>
          <div className="list">
            {review.shares.map((share) => (
              <div className="list-item" key={share.id}>
                <div className="person">
                  <Avatar name={share.name} size={32} />
                  <strong>{share.name}</strong>
                </div>
                <span className="mono">{formatToken(share.amount, token.decimals, token.symbol)}</span>
              </div>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 14 }}>
            Fee:{" "}
            {review.feeSource === "live"
              ? formatToken(review.fee, token.decimals, token.symbol)
              : "Quote unavailable right now"}
          </p>
          <button className="btn btn-primary" disabled={busy} onClick={() => void confirmPay()}>
            {busy ? "Signing…" : "Sign and pay"}
          </button>
        </Sheet>
      ) : null}

      {receipt && token ? (
        <Sheet title="Payment receipt" onClose={() => setReceipt(null)}>
          <div className="row">
            <PrivateBadge />
            <span className="pill">{receipt.mode === "preview" ? "Preview" : "Live"}</span>
          </div>
          <div className="receipt-total">
            {formatUnits(
              receipt.shares.reduce((sum, share) => sum + share.amount, 0n),
              token.decimals,
            )}{" "}
            {token.symbol}
          </div>
          <div className="list">
            {receipt.shares.map((share) => (
              <div className="list-item" key={share.id}>
                <div className="person">
                  <Avatar name={share.name} size={32} />
                  <strong>{share.name}</strong>
                </div>
                <span className="mono">{formatToken(share.amount, token.decimals, token.symbol)}</span>
              </div>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 14 }}>
            {receipt.mode === "preview"
              ? "No funds moved in Preview. The payment was signed on this device."
              : receipt.txHash
                ? `Live payment completed. ${receipt.txHash}`
                : "Live payment completed."}
          </p>
        </Sheet>
      ) : null}
    </div>
  );
}
