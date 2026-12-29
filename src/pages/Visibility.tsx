import { useQuanta } from "../state/QuantaProvider";

export function Visibility() {
  const { mode } = useQuanta();
  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Who sees what</h1>
          <p className="muted">
            A Quanta payment is private on the public chain. It is not invisible to every party.
          </p>
        </div>
      </div>
      <div className="card" style={{ overflowX: "auto" }}>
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
              <td>That a shielded transfer was posted. A public deposit or withdrawal can reveal a wallet.</td>
              <td>The sender, the recipients, the token, or the amounts of a shielded payment.</td>
            </tr>
            <tr>
              <td>Collector</td>
              <td>The split rules, member Pay Addresses, the collector balance, and the payment they sign.</td>
              <td>A member’s unrelated private balances.</td>
            </tr>
            <tr>
              <td>Each member</td>
              <td>Their own Pay Address and the amount they receive or owe.</td>
              <td>Other members’ shares, unless they were given the same group or split link.</td>
            </tr>
            <tr>
              <td>AnomaPay prover</td>
              <td>The transfer contents required to generate the proof.</td>
              <td>A way to alter a signed payment or spend the funds.</td>
            </tr>
            <tr>
              <td>AnomaPay indexer</td>
              <td>The account’s discovery key, which lets it find that account’s notes.</td>
              <td>The note amounts, and any ability to move funds.</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ marginTop: 16 }}>
        {mode === "preview"
          ? "Preview signs the same kind of payment, then settles it on this device. No chain record is created."
          : "Live payments are proven by AnomaPay and posted as shielded transfers."}
      </p>
    </div>
  );
}
