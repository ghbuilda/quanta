import { NavLink, Outlet } from "react-router-dom";

export function DocsLayout() {
  return (
    <section className="section">
      <div className="wrap docs">
        <div className="row" style={{ marginBottom: 24 }}>
          <NavLink to="/docs" end className="btn btn-ghost btn-small">
            Using Quanta
          </NavLink>
          <NavLink to="/docs/privacy" className="btn btn-ghost btn-small">
            Privacy model
          </NavLink>
          <NavLink to="/docs/anomapay" className="btn btn-ghost btn-small">
            AnomaPay
          </NavLink>
        </div>
        <Outlet />
      </div>
    </section>
  );
}

export function DocsHome() {
  return (
    <>
      <h1>Using Quanta</h1>
      <p className="muted">
        Quanta is a private cashier for shared money. You can split incoming revenue or settle a group bill.
      </p>
      <h2>Create an account</h2>
      <p>
        Open the app and create an account with a passkey, or keep a key on this device.
        Your Pay Address is what other people use to pay you. It is safe to share.
      </p>
      <h2>Split revenue</h2>
      <p>
        Add members with their Pay Addresses and either percentages or fixed amounts.
        Share the collection link. When the collector balance is ready, review the shares
        and sign one payment that pays everyone together.
      </p>
      <h2>Settle a group</h2>
      <p>
        Create a group, invite members, and record expenses. Quanta reduces the debts to
        the fewest payments. Each person who owes money gets a personal settle-up link.
      </p>
      <h2>Preview and Live</h2>
      <p>
        Preview is the default when an account has no shielded balance. It still creates
        real keys, real Pay Addresses, and a real signed payment, then settles locally.
        Live sends that payment on BNB Smart Chain when the account holds funds.
        To add funds, deposit from anomapay.app to your Pay Address.
      </p>
    </>
  );
}

export function DocsPrivacy() {
  return (
    <>
      <h1>Privacy model</h1>
      <p>
        A shielded transfer hides the sender, the receivers, the token, and the amount
        from the public chain. A deposit or withdrawal from a public wallet is different:
        that first or last step can be seen on chain.
      </p>
      <h2>What stays on your device</h2>
      <p>
        Keys stay in this browser. Group expenses travel in the link itself, encrypted
        with the AnomaPay SDK, so Quanta does not keep a plaintext copy on a server.
        Anyone who holds a group link can open what that link contains. Personal settle-up
        links show only the share that person needs to pay.
      </p>
      <h2>What AnomaPay learns</h2>
      <p>
        The proving service sees the contents of a transfer because it builds the proof.
        It cannot change a payment your key has signed, and it cannot spend your funds.
        The indexer receives a discovery key so it can find your notes. It cannot read
        the amounts or move the money.
      </p>
    </>
  );
}

export function DocsAnomaPay() {
  return (
    <>
      <h1>AnomaPay integration</h1>
      <p>
        Quanta uses the AnomaPay app SDK in the browser. Chain and token details are
        loaded from AnomaPay’s public configuration. Balances are read from the indexer.
        Payments are built as multi-recipient shielded transfers and signed on the device.
      </p>
      <h2>Networks</h2>
      <p>
        The default network is BNB Smart Chain. The default token is USDT, with decimals
        read from the live configuration. There is no AnomaPay test network, so Live
        payments move real funds. Preview exists so you can rehearse a payout without
        spending anything.
      </p>
      <h2>Fees</h2>
      <p>
        Live payments ask AnomaPay for a fee quote and include that fee in the same
        transfer. If the quote cannot be fetched, Quanta says so instead of inventing a
        receipt.
      </p>
    </>
  );
}
