import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AddressLine, Avatar, Banner, PrivateBadge } from "../components/ui";
import { decodeFragment, readHashParam } from "../lib/links";
import { readSplits } from "../lib/store";

type CollectPayload = {
  id: string;
  name: string;
  note: string;
  collectorPayAddress: string;
  members: { name: string }[];
};

export function Collect() {
  const { id } = useParams();
  const [payload, setPayload] = useState<CollectPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const local = readSplits().find((split) => split.id === id);
    const fragment = readHashParam("d");
    if (fragment) {
      decodeFragment<CollectPayload>(fragment).then(setPayload).catch(() => setError("This collection link could not be opened."));
      return;
    }
    if (local) {
      setPayload({
        id: local.id, name: local.name, note: local.note,
        collectorPayAddress: local.collectorPayAddress,
        members: local.members.map((member) => ({ name: member.name })),
      });
      return;
    }
    setError("This collection link is missing its details.");
  }, [id]);

  return (
    <section className="link-page">
      <div className="wrap link-card">
        <div className="kicker">Collection</div>
        <h1 style={{ fontSize: 48, margin: "12px 0" }}>{payload?.name ?? "Pay this split"}</h1>
        <p className="lede" style={{ fontSize: 18 }}>{payload?.note ?? "Send a private payment to the collector."}</p>
        {error ? <Banner tone="warn">{error}</Banner> : null}
        {payload ? (
          <div className="settle-card stack">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <PrivateBadge />
              <span className="pill">{payload.members.length} members</span>
            </div>
            <div className="row">
              {payload.members.map((member) => (
                <span className="person" key={member.name}><Avatar name={member.name} size={28} />{member.name}</span>
              ))}
            </div>
            <div>
              <div className="muted caption">Collector Pay Address</div>
              <AddressLine value={payload.collectorPayAddress} />
            </div>
            <p className="muted caption">Pay from an AnomaPay balance to keep this private. Fund an account at <a href="https://anomapay.app" target="_blank" rel="noreferrer">anomapay.app</a>.</p>
            <Link to="/app" className="btn btn-accent">Open Quanta</Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
