import { Avatar, PrivateBadge } from "../components/ui";

const rows = [
  ["Public chain", "That a shielded transfer was posted. A public deposit or withdrawal can reveal a wallet.", "The sender, recipients, token, or amounts."],
  ["Collector", "The split rules, member addresses, and the payment they sign.", "A member’s unrelated private balances."],
  ["Each member", "Their own Pay Address and the amount they receive or owe.", "Other members’ shares, unless they hold the same link."],
  ["AnomaPay prover", "The transfer contents required to generate the proof.", "A way to alter a signed payment or spend the funds."],
  ["AnomaPay indexer", "The account’s discovery key, used to find that account’s notes.", "The note amounts, and any ability to move funds."],
];

export function Visibility() {
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Who sees what</h1>
          <p className="muted">A Quanta payment is private on the public chain. It is not invisible to every party.</p>
        </div>
      </div>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <div className="kicker">Same payment</div>
            <h3>Studio payout · 1,250.00 USDT</h3>
          </div>
          <PrivateBadge />
        </div>
        <div className="lens-board" style={{ marginTop: 0 }}>
          <article className="lens" style={{ minHeight: 280 }}>
            <div className="kicker">Public chain</div>
            <h3>Sealed</h3>
            <div className="lens-ui">
              <div className="sealed-packet" style={{ margin: "8px auto" }}>Sealed</div>
            </div>
          </article>
          <article className="lens" style={{ minHeight: 280 }}>
            <div className="kicker">Collector</div>
            <h3>The split</h3>
            <div className="lens-ui">
              {["Maya", "Ken", "Rio"].map((name, index) => (
                <div className="legend-row" key={name}>
                  <span className="person"><Avatar name={name} size={28} />{name}</span>
                  <span className="mono">{["500.00", "437.50", "312.50"][index]}</span>
                </div>
              ))}
            </div>
          </article>
          <article className="lens" style={{ minHeight: 280 }}>
            <div className="kicker">Maya</div>
            <h3>Her receipt</h3>
            <div className="lens-ui">
              <div className="legend-row"><span className="person"><Avatar name="Maya" size={28} />Maya</span><span className="mono">500.00</span></div>
              <div className="legend-row"><span className="redact" style={{ width: "42%" }} /><span className="redact" style={{ width: 48 }} /></div>
            </div>
          </article>
          <article className="lens" style={{ minHeight: 280 }}>
            <div className="kicker">AnomaPay</div>
            <h3>The proof</h3>
            <div className="lens-ui">
              <div className="legend-row"><span>Prover</span><span className="caption">Proves</span></div>
              <div className="legend-row"><span>Indexer</span><span className="caption">Finds notes</span></div>
              <div className="legend-row"><span>Spend</span><span className="caption">Neither can</span></div>
            </div>
          </article>
        </div>
      </div>
      <div className="grid-2">
        {rows.map(([party, can, cannot]) => (
          <article className="card" key={party}>
            <h3 style={{ marginBottom: 10, fontSize: 20 }}>{party}</h3>
            <p><strong>Can see.</strong> {can}</p>
            <p className="muted"><strong>Cannot see.</strong> {cannot}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
