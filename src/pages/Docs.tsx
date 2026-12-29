import { NavLink, Outlet } from "react-router-dom";

export function DocsLayout() {
  return (
    <section className="section">
      <div className="wrap docs">
        <div className="row" style={{ marginBottom: 24 }}>
          <NavLink to="/docs" end className="btn btn-ghost btn-small">Using Quanta</NavLink>
          <NavLink to="/docs/privacy" className="btn btn-ghost btn-small">Privacy model</NavLink>
          <NavLink to="/docs/anomapay" className="btn btn-ghost btn-small">AnomaPay</NavLink>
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
      <p className="muted">Quanta is a private cashier for shared money.</p>
      <h2>Create an account</h2>
      <p>Open the app and create an account with a passkey, or keep a key on this device. Your Pay Address is safe to share.</p>
      <h2>Split revenue</h2>
      <p>Add members and shares, share a collection link, then review and pay everyone together.</p>
      <h2>Settle a group</h2>
      <p>Create a group, record expenses, and send each person a private link for their share.</p>
      <h2>Preview and Live</h2>
      <p>Preview is the default when an account has no balance. It still creates real keys and signs a real payment, then settles locally. Live sends that payment on BNB Chain. To add funds, deposit from anomapay.app.</p>
    </>
  );
}

export function DocsPrivacy() {
  return (
    <>
      <h1>Privacy model</h1>
      <p>A shielded transfer hides the sender, receivers, token, and amount from the public chain. A deposit or withdrawal from a public wallet can still be seen.</p>
      <h2>What stays on your device</h2>
      <p>Keys stay in this browser. Group details travel in the link, encrypted on the device. Anyone with a group link can open what that link contains.</p>
      <h2>What AnomaPay learns</h2>
      <p>The proving service sees transfer contents to build the proof and cannot spend funds. The indexer receives a discovery key so it can find notes, and cannot move them.</p>
    </>
  );
}

export function DocsAnomaPay() {
  return (
    <>
      <h1>AnomaPay</h1>
      <p>Quanta uses the AnomaPay app SDK in the browser. Chain details load from AnomaPay’s public configuration. Balances are read from the indexer. Payments are signed on the device.</p>
      <h2>Networks</h2>
      <p>The default network is BNB Smart Chain. The default token is USDT. There is no test network, so Live payments move real funds. Preview exists so you can rehearse a payout.</p>
    </>
  );
}
