import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const MEMBERS = [
  { name: "Maya", amount: "500.00" },
  { name: "Ken", amount: "437.50" },
  { name: "Rio", amount: "312.50" },
];

function HeroVisual() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStep((current) => (current + 1) % 5);
    }, 1100);
    return () => window.clearInterval(timer);
  }, []);

  const collector = step === 0 ? "1,250.00" : step >= 4 ? "1,250.00" : "0.00";

  return (
    <div className="visual" aria-hidden="true">
      <div className="visual-head">
        <strong>Studio payout</strong>
        <span className="pill pill-accent">One private transfer</span>
      </div>
      <div className="pay-card">
        <div className="muted">Collector balance</div>
        <div className="amount">{collector} USDT</div>
      </div>
      <div className="flow-track">
        <svg viewBox="0 0 320 42" preserveAspectRatio="none">
          <path d="M160 2 C160 18, 54 18, 54 40" fill="none" stroke="currentColor" opacity="0.18" />
          <path d="M160 2 C160 18, 160 18, 160 40" fill="none" stroke="currentColor" opacity="0.18" />
          <path d="M160 2 C160 18, 266 18, 266 40" fill="none" stroke="currentColor" opacity="0.18" />
          {step > 0 && step < 4 ? (
            <>
              <circle className="flow-dot" cx="160" cy="4" r="3.5" style={{ ["--dx" as string]: "-106px" }} />
              <circle className="flow-dot" cx="160" cy="4" r="3.5" style={{ ["--dx" as string]: "0px" }} />
              <circle className="flow-dot" cx="160" cy="4" r="3.5" style={{ ["--dx" as string]: "106px" }} />
            </>
          ) : null}
        </svg>
      </div>
      <div className="split-row">
        {MEMBERS.map((member, index) => (
          <div key={member.name} className={`member-card ${step > index ? "is-live" : ""}`}>
            <div className="muted">{member.name}</div>
            <strong className="mono">{step > index ? member.amount : "—"}</strong>
          </div>
        ))}
      </div>
      <div className="chain-card">
        <div className="muted">What the public chain sees</div>
        <div className="redacted">
          <span />
          <span />
          <span />
        </div>
        <p className="muted" style={{ margin: "10px 0 0" }}>
          A private payment happened. Sender, recipients, and amounts stay hidden.
        </p>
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
            <div className="eyebrow">Private money for teams and friends</div>
            <h1>Get paid together. Keep the amounts private.</h1>
            <p className="lede">
              Quanta helps creators split incoming revenue and helps groups settle a trip,
              a dinner, or a shared flat — without publishing who received what.
            </p>
            <div className="hero-actions">
              <Link to="/app" className="btn btn-primary">
                Start privately
              </Link>
              <a href="#how" className="btn btn-ghost">
                See how it works
              </a>
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <h2>Two ways to settle, one quiet ledger.</h2>
          <p className="muted" style={{ maxWidth: 620 }}>
            Share a link, collect what you are owed, and pay everyone in a single private transfer.
          </p>
          <div className="grid-2" style={{ marginTop: 28 }}>
            <article className="card">
              <div className="step-num">1</div>
              <h3>Revenue splits</h3>
              <p className="muted">
                Create a split for a studio, a newsletter, or a small team. Share a collection
                link. When the money arrives, review the shares and pay every member at once.
              </p>
            </article>
            <article className="card">
              <div className="step-num">2</div>
              <h3>Group settle-up</h3>
              <p className="muted">
                Open a group for a trip or a household. Record expenses, see who owes whom,
                and send each person a private link to pay their share.
              </p>
            </article>
          </div>
          <div className="grid-3" style={{ marginTop: 16 }}>
            <article className="card">
              <div className="step-num">A</div>
              <h3>Create an account</h3>
              <p className="muted">Use a passkey or a key kept on this device. No exchange signup.</p>
            </article>
            <article className="card">
              <div className="step-num">B</div>
              <h3>Share a link</h3>
              <p className="muted">Collection and settle-up links carry the details in the URL, not on a public server.</p>
            </article>
            <article className="card">
              <div className="step-num">C</div>
              <h3>Pay once</h3>
              <p className="muted">One signed transfer can pay every recipient together.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="privacy">
        <div className="wrap">
          <h2>Who sees what</h2>
          <p className="muted" style={{ maxWidth: 640 }}>
            Privacy is only useful when it is honest. Here is the real boundary for a Quanta payment.
          </p>
          <div className="card" style={{ marginTop: 24, overflowX: "auto" }}>
            <table className="see-table">
              <thead>
                <tr>
                  <th>Party</th>
                  <th>Can see</th>
                  <th>Cannot see</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Public chain</td>
                  <td>That a shielded payment was posted</td>
                  <td>Sender, recipients, token, or amounts</td>
                </tr>
                <tr>
                  <td>Collector</td>
                  <td>The split they created and the payment they sign</td>
                  <td>A member’s other private balances</td>
                </tr>
                <tr>
                  <td>Each member</td>
                  <td>Their own receipt and Pay Address</td>
                  <td>Anyone else’s full statement, unless they were given the same link</td>
                </tr>
                <tr>
                  <td>AnomaPay prover</td>
                  <td>The transfer contents needed to prove the payment</td>
                  <td>A way to spend the funds</td>
                </tr>
                <tr>
                  <td>AnomaPay indexer</td>
                  <td>The discovery key, so it can find that account’s notes</td>
                  <td>A way to read amounts or move funds</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}
