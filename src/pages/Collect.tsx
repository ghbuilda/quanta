import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AddressLine, Banner } from "../components/ui";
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
      decodeFragment<CollectPayload>(fragment)
        .then(setPayload)
        .catch(() => setError("This collection link could not be opened."));
      return;
    }
    if (local) {
      setPayload({
        id: local.id,
        name: local.name,
        note: local.note,
        collectorPayAddress: local.collectorPayAddress,
        members: local.members.map((member) => ({ name: member.name })),
      });
      return;
    }
    setError("This collection link is missing its details.");
  }, [id]);

  return (
    <section className="section">
      <div className="wrap" style={{ maxWidth: 680 }}>
        <p className="eyebrow">Collection</p>
        <h1>{payload?.name ?? "Pay this split"}</h1>
        <p className="muted">{payload?.note ?? "Send a private payment to the collector address."}</p>
        {error ? <Banner tone="warn">{error}</Banner> : null}
        {payload ? (
          <div className="card stack" style={{ marginTop: 24 }}>
            <div>
              <div className="muted">Collector Pay Address</div>
              <AddressLine value={payload.collectorPayAddress} />
            </div>
            <p className="muted">
              Pay from an existing AnomaPay balance to keep the payment private. You can fund an
              account at{" "}
              <a href="https://anomapay.app" target="_blank" rel="noreferrer">
                anomapay.app
              </a>
              .
            </p>
            <p className="muted">Members: {payload.members.map((member) => member.name).join(", ")}</p>
            <Link to="/app" className="btn btn-primary">
              Open Quanta
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
