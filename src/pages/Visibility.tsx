export function Visibility() {
  const rows = [
    ["Public chain", "That a shielded transfer was posted. A public deposit or withdrawal can reveal a wallet.", "The sender, recipients, token, or amounts."],
    ["Collector", "The split rules, member addresses, and the payment they sign.", "A member’s unrelated private balances."],
    ["Each member", "Their own Pay Address and the amount they receive or owe.", "Other members’ shares, unless they hold the same link."],
    ["AnomaPay prover", "The transfer contents required to generate the proof.", "A way to alter a signed payment or spend the funds."],
    ["AnomaPay indexer", "The account’s discovery key, used to find that account’s notes.", "The note amounts, and any ability to move funds."],
  ];
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Who sees what</h1>
          <p className="muted">A Quanta payment is private on the public chain. It is not invisible to every party.</p>
        </div>
      </div>
      <div className="grid-2">
        {rows.map(([party, can, cannot]) => (
          <article className="card" key={party}>
            <h3 style={{ marginBottom: 10 }}>{party}</h3>
            <p><strong>Can see.</strong> {can}</p>
            <p className="muted"><strong>Cannot see.</strong> {cannot}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
