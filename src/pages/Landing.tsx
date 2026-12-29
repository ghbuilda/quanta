import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, BrandMark, PrivateBadge } from "../components/ui";

const MEMBERS = [
  { name: "Maya", amount: "500.00" },
  { name: "Ken", amount: "437.50" },
  { name: "Rio", amount: "312.50" },
];

function SignatureVisual() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setStep((value) => (value + 1) % 6), 900);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="stage" aria-hidden="true">
      <div className="stage-head">
        <strong>Incoming payment</strong>
        <PrivateBadge />
      </div>
      <div className="lanes">
        <div className="lane">
          <h3>Private lane</h3>
          <div className="packet">{step === 0 ? "1,250.00" : "Split"}</div>
          <div className="travel">
            {MEMBERS.map((member, index) =>
              step > index ? (
                <span
                  key={member.name}
                  className="travel-packet"
                  style={{ ["--to" as string]: `${18 + index * 28}%`, animationDelay: `${index * 80}ms` }}
                />
              ) : null,
            )}
          </div>
          {MEMBERS.map((member, index) => (
            <div className="member-dest" key={member.name}>
              <span className="person">
                <Avatar name={member.name} size={28} />
                {member.name}
              </span>
              <span className="mono">{step > index + 1 ? member.amount : "—"}</span>
            </div>
          ))}
        </div>
        <div className="lane">
          <h3>Public chain</h3>
          <div className="packet packet-sealed">{step > 0 ? "Sealed" : "Waiting"}</div>
          <p className="muted" style={{ marginTop: 16, fontSize: 13 }}>
            A payment happened. Sender, recipients, and amounts stay hidden.
          </p>
        </div>
      </div>
    </div>
  );
}

function ProductShot() {
  return (
    <div className="product-frame">
      <div style={{ display: "grid", gridTemplateColumns: "180px 1fr", minHeight: 320 }}>
        <div style={{ borderRight: "1px solid var(--line)", padding: 16 }}>
          <div className="brand" style={{ marginBottom: 16 }}>
            <BrandMark /> Quanta
          </div>
          <div className="muted" style={{ fontSize: 13 }}>Home</div>
          <div style={{ marginTop: 8 }}>Splits</div>
          <div className="muted" style={{ marginTop: 8, fontSize: 13 }}>Groups</div>
        </div>
        <div style={{ padding: 20 }}>
          <div className="muted">Available</div>
          <div className="balance-hero">1,250.00 USDT</div>
          <div className="row" style={{ margin: "16px 0" }}>
            <span className="btn btn-primary btn-small">New split</span>
            <span className="btn btn-ghost btn-small">New group</span>
          </div>
          <div className="mini-ui">
            <div className="mini-row"><span>Studio payout</span><span className="mono">1,250.00</span></div>
            <div className="mini-row"><span>Lisbon trip</span><span className="mono">30.00</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Landing() {
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <div className="kicker">Private money, shared cleanly</div>
            <h1>Get paid together. Keep the amounts private.</h1>
            <p className="lede">
              Split incoming revenue or settle a trip without publishing who received what.
            </p>
            <div className="hero-actions">
              <Link to="/app" className="btn btn-accent">Start privately</Link>
              <a href="#product" className="btn btn-ghost">See the product</a>
            </div>
          </div>
          <SignatureVisual />
        </div>
      </section>

      <section className="section" id="product">
        <div className="wrap">
          <div className="kicker">The product</div>
          <h2>A quiet cashier for shared money.</h2>
          <p className="muted" style={{ maxWidth: 520, marginBottom: 24 }}>
            Collect once, review the shares, and pay everyone in a single private transfer.
          </p>
          <ProductShot />
        </div>
      </section>

      <section className="section">
        <div className="wrap grid-2">
          <article className="card">
            <div className="kicker">Creators and teams</div>
            <h3 style={{ fontSize: 28, margin: "10px 0" }}>Split what came in.</h3>
            <p className="muted">Add members, set shares, and pay the whole team together.</p>
            <div className="mini-ui" style={{ marginTop: 18 }}>
              <div className="mini-row"><span className="person"><Avatar name="Maya" size={24} /> Maya · 40%</span><span className="mono">500.00</span></div>
              <div className="mini-row"><span className="person"><Avatar name="Ken" size={24} /> Ken · 35%</span><span className="mono">437.50</span></div>
              <div className="mini-row"><span className="person"><Avatar name="Rio" size={24} /> Rio · 25%</span><span className="mono">312.50</span></div>
            </div>
          </article>
          <article className="card">
            <div className="kicker">Friends and trips</div>
            <h3 style={{ fontSize: 28, margin: "10px 0" }}>Settle without a public tally.</h3>
            <p className="muted">Record the dinner, send each person their own link, and pay in two taps.</p>
            <div className="mini-ui" style={{ marginTop: 18 }}>
              <div className="mini-row"><span>Dinner · paid by You</span><span className="mono">90.00</span></div>
              <div className="mini-row"><span>Alex pays You</span><span className="mono">30.00</span></div>
              <div className="mini-row"><span>Sam pays You</span><span className="mono">30.00</span></div>
            </div>
          </article>
        </div>
      </section>

      <section className="section" id="privacy">
        <div className="wrap">
          <div className="kicker">Who sees what</div>
          <h2>Private on the chain. Honest about the rest.</h2>
          <p className="muted" style={{ maxWidth: 560, marginBottom: 24 }}>
            A shielded payment hides the details from the public. The people and services involved still have a clear, limited view.
          </p>
          <div className="compare">
            <article className="card compare-card">
              <div className="kicker">Public chain</div>
              <div className="packet packet-sealed" style={{ margin: "16px 0" }}>Sealed packet</div>
              <p className="muted">Sees that a payment happened. Not who paid, who received, or how much.</p>
            </article>
            <article className="card compare-card">
              <div className="kicker">The people in the payment</div>
              <div className="mini-ui" style={{ marginTop: 16 }}>
                <div className="mini-row"><span>Collector</span><span>Sees the split they signed</span></div>
                <div className="mini-row"><span>Each member</span><span>Sees their own receipt</span></div>
              </div>
            </article>
          </div>
          <div className="grid-3">
            {[
              ["Collector", "The split they created", "A member’s other balances"],
              ["AnomaPay prover", "The transfer it must prove", "A way to spend the funds"],
              ["AnomaPay indexer", "A discovery key for that account", "Amounts, or any ability to move funds"],
            ].map(([party, can, cannot]) => (
              <article className="card" key={party}>
                <strong>{party}</strong>
                <p className="see-yes">Can see: {can}</p>
                <p className="see-no">Cannot see: {cannot}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap card" style={{ display: "flex", justifyContent: "space-between", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <div className="kicker">How it works</div>
            <h2 style={{ fontSize: 32, marginTop: 8 }}>Runs on AnomaPay, on BNB Chain.</h2>
            <p className="muted" style={{ maxWidth: 520 }}>
              Keys stay on your device. You share a link, review the payment, and sign once.
            </p>
          </div>
          <Link to="/app" className="btn btn-accent">Open Quanta</Link>
        </div>
      </section>
    </>
  );
}
