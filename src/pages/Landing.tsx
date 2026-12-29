import { Link } from "react-router-dom";
import { SignatureVisual } from "../components/SignatureVisual";
import { Avatar, BrandMark, MEMBER_TONES, PrivateBadge, SplitRing } from "../components/ui";

function ProductShot() {
  return (
    <div className="product-wrap">
      <div className="product-frame product-float">
        <div className="product-shot">
          <div className="product-rail">
            <div className="brand" style={{ marginBottom: 22 }}>
              <BrandMark /> Quanta
            </div>
            {["Home", "Splits", "Groups", "Who sees what", "Account"].map((item, index) => (
              <div key={item} className={`nav-item ${index === 0 ? "on" : ""}`}>{item}</div>
            ))}
          </div>
          <div className="product-main">
            <div className="shot-balance">
              <div>
                <div className="kicker">Available</div>
                <div className="balance-hero">1,250.00 <span style={{ fontSize: 20 }}>USDT</span></div>
                <div className="muted caption">Last receipt · Studio payout</div>
              </div>
              <PrivateBadge />
            </div>
            <div className="shot-grid" style={{ marginBottom: 12 }}>
              <div className="card" style={{ padding: 16 }}>
                <div className="kicker" style={{ marginBottom: 8 }}>Recent activity</div>
                {[
                  ["Maya", "Studio payout", "Maya, Ken, Rio", "1,250.00"],
                  ["Alex", "Lisbon trip", "Alex paid Daries", "30.00"],
                  ["Ada", "Newsletter drop", "Ada, Noor", "840.00"],
                ].map(([avatar, title, detail, amount]) => (
                  <div className="activity-row" key={title}>
                    <div className="person">
                      <Avatar name={avatar} size={32} />
                      <div>
                        <strong>{title}</strong>
                        <div className="muted caption">{detail}</div>
                      </div>
                    </div>
                    <span className="mono">{amount}</span>
                  </div>
                ))}
              </div>
              <div className="card" style={{ padding: 16 }}>
                <div className="kicker" style={{ marginBottom: 8 }}>Open split</div>
                <strong>Studio payout</strong>
                <div className="muted caption" style={{ marginBottom: 12 }}>March revenue</div>
                {[
                  ["Maya", "40%", "500.00"],
                  ["Ken", "35%", "437.50"],
                  ["Rio", "25%", "312.50"],
                ].map(([name, pct, amount], index) => (
                  <div className="legend-row" key={name}>
                    <span className="person">
                      <span className="swatch" style={{ background: MEMBER_TONES[index] }} />
                      {name} · {pct}
                    </span>
                    <span className="mono">{amount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LensPayment({ mode }: { mode: "public" | "collector" | "member" | "services" }) {
  if (mode === "public") {
    return (
      <div className="lens-ui">
        <div className="sealed-packet" style={{ margin: "18px auto" }}>Sealed</div>
        <div className="blurred" aria-hidden="true">
          <div className="legend-row"><span>Maya</span><span className="mono">500.00</span></div>
          <div className="legend-row"><span>Ken</span><span className="mono">437.50</span></div>
          <div className="legend-row"><span>Rio</span><span className="mono">312.50</span></div>
        </div>
      </div>
    );
  }
  if (mode === "collector") {
    return (
      <div className="lens-ui">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
          <strong>Studio payout</strong>
          <PrivateBadge />
        </div>
        {[
          ["Maya", "500.00"],
          ["Ken", "437.50"],
          ["Rio", "312.50"],
        ].map(([name, amount]) => (
          <div className="legend-row" key={name}>
            <span className="person"><Avatar name={name} size={28} />{name}</span>
            <span className="mono">{amount}</span>
          </div>
        ))}
      </div>
    );
  }
  if (mode === "member") {
    return (
      <div className="lens-ui">
        <div className="legend-row">
          <span className="person"><Avatar name="Maya" size={28} />Maya</span>
          <span className="mono">500.00</span>
        </div>
        <div className="legend-row"><span className="redact" style={{ width: "46%" }} /><span className="redact" style={{ width: 54 }} /></div>
        <div className="legend-row"><span className="redact" style={{ width: "38%" }} /><span className="redact" style={{ width: 54 }} /></div>
        <p className="caption" style={{ marginTop: 16 }}>Maya sees her receipt only.</p>
      </div>
    );
  }
  return (
    <div className="lens-ui">
      <div className="legend-row"><span>Prover</span><span className="caption">Sees the transfer to prove it</span></div>
      <div className="legend-row"><span>Indexer</span><span className="caption">Finds notes for an account</span></div>
      <div className="legend-row"><span>Spend</span><span className="caption">Neither can move funds</span></div>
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
          <p className="lede" style={{ marginBottom: 32 }}>
            Collect once, review the shares, and pay everyone in a single private transfer.
          </p>
          <ProductShot />
        </div>
      </section>

      <section className="section">
        <div className="wrap editorial">
          <div>
            <div className="kicker">Creators and teams</div>
            <h2>Split what came in.</h2>
            <p className="lede">Add members, set shares, and pay the whole team together. Remainders stay exact to the last unit.</p>
          </div>
          <div className="mini-stage">
            <div className="mini-head">
              <div>
                <div className="kicker">Studio payout</div>
                <strong>1,250.00 USDT</strong>
              </div>
              <PrivateBadge />
            </div>
            <div className="mini-donut">
              <SplitRing
                size={180}
                totalLabel="100%"
                parts={[
                  { id: "maya", weight: 40 },
                  { id: "ken", weight: 35 },
                  { id: "rio", weight: 25 },
                ]}
              />
              <div>
                {[
                  ["Maya", "40%", "500.00"],
                  ["Ken", "35%", "437.50"],
                  ["Rio", "25%", "312.50"],
                ].map(([name, pct, amount], index) => (
                  <div className="legend-row" key={name}>
                    <span className="person">
                      <Avatar name={name} size={32} tone={MEMBER_TONES[index]} />
                      <span>{name} · {pct}</span>
                    </span>
                    <span className="mono">{amount}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap editorial reverse">
          <div className="mini-stage">
            <div className="mini-head">
              <div>
                <div className="kicker">Lisbon trip</div>
                <strong>Your share</strong>
              </div>
              <PrivateBadge />
            </div>
            <div className="settle-amount" style={{ fontSize: 48 }}>30.00</div>
            <div className="muted caption" style={{ marginBottom: 18 }}>USDT · pay Alex privately</div>
            {[
              ["Dinner in Alfama", "Paid by Daries", "90.00"],
              ["Airport taxi", "Paid by Alex", "36.00"],
              ["Alex pays Daries", "Personal link", "30.00"],
            ].map(([title, detail, amount]) => (
              <div className="member-pay" key={title}>
                <span>
                  <strong>{title}</strong>
                  <div className="muted caption">{detail}</div>
                </span>
                <span className="mono">{amount}</span>
              </div>
            ))}
            <div className="btn btn-accent btn-block" style={{ marginTop: 18 }}>Pay privately</div>
          </div>
          <div>
            <div className="kicker">Friends and trips</div>
            <h2>Settle without a public tally.</h2>
            <p className="lede">Record the dinner, send each person their own link, and pay in two taps. Nobody else sees the rest of the table.</p>
          </div>
        </div>
      </section>

      <section className="section" id="privacy">
        <div className="wrap">
          <div className="kicker">Who sees what</div>
          <h2>One payment. Four different views.</h2>
          <p className="lede">The same studio payout, seen by the public chain, the collector, one member, and AnomaPay.</p>
          <div className="lens-board">
            <article className="lens">
              <div className="kicker">Public chain</div>
              <h3>Sealed</h3>
              <LensPayment mode="public" />
              <p>Sender, recipients, and amounts stay hidden behind one frosted packet.</p>
            </article>
            <article className="lens">
              <div className="kicker">Collector</div>
              <h3>The split</h3>
              <LensPayment mode="collector" />
              <p>Sees the members, the shares, and the payment they sign.</p>
            </article>
            <article className="lens">
              <div className="kicker">Each member</div>
              <h3>Their receipt</h3>
              <LensPayment mode="member" />
              <p>Sees their own amount. Not anyone else’s, unless they hold the same link.</p>
            </article>
            <article className="lens">
              <div className="kicker">AnomaPay</div>
              <h3>The proof</h3>
              <LensPayment mode="services" />
              <p>The prover sees the transfer to prove it. The indexer can find notes. Neither can spend.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="wrap cta-band">
        <div>
          <div className="kicker" style={{ color: "inherit" }}>BNB Chain</div>
          <h2>Runs on AnomaPay. Keys stay on your device.</h2>
          <p>Share a link, review the payment, and sign once. Preview lets you rehearse the whole flow before any funds move.</p>
        </div>
        <div className="hero-actions" style={{ marginTop: 0, justifyContent: "flex-end" }}>
          <Link to="/app" className="btn btn-accent">Open Quanta</Link>
          <Link to="/docs" className="btn btn-ghost" style={{ color: "var(--bg)", borderColor: "rgba(255,255,255,0.18)", background: "transparent" }}>Read the docs</Link>
        </div>
      </section>
    </>
  );
}
