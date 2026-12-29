import { NavLink, Outlet } from "react-router-dom";
import { useQuanta } from "../state/QuantaProvider";

export function MarketingShell() {
  const { theme, toggleTheme } = useQuanta();
  return (
    <div className="shell">
      <header className="nav">
        <div className="wrap nav-inner">
          <NavLink to="/" className="brand">
            <span className="brand-mark">Q</span>
            Quanta
          </NavLink>
          <nav className="nav-links">
            <a href="/#how">How it works</a>
            <a href="/#privacy">Who sees what</a>
            <NavLink to="/docs">Docs</NavLink>
          </nav>
          <div className="nav-actions">
            <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "light" ? "☾" : "☀"}
            </button>
            <NavLink to="/app" className="btn btn-primary">
              Open Quanta
            </NavLink>
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="footer">
        <div className="wrap footer-inner">
          <span>Quanta. Private payouts for people who work and travel together.</span>
          <div className="row">
            <a href="https://x.com/0xelegant" target="_blank" rel="noreferrer">
              X
            </a>
            <a href="https://github.com/ghbuilda/quanta" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <NavLink to="/docs">Docs</NavLink>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AppShell() {
  const { theme, toggleTheme, mode, setMode, account, chain, token, configSource } = useQuanta();
  return (
    <div className="shell">
      <header className="nav">
        <div className="wrap-wide nav-inner">
          <NavLink to="/" className="brand">
            <span className="brand-mark">Q</span>
            Quanta
          </NavLink>
          <div className="row">
            <span className="pill pill-accent">{mode === "preview" ? "Preview" : "Live"}</span>
            {chain && token ? (
              <span className="pill">
                {chain.networkName ?? "BNB Smart Chain"} · {token.symbol}
              </span>
            ) : null}
            {configSource ? (
              <span className="pill">
                {configSource === "live"
                  ? "Live network"
                  : configSource === "cache"
                    ? "Cached network"
                    : "Last known network"}
              </span>
            ) : null}
            <button className="theme-toggle" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "light" ? "☾" : "☀"}
            </button>
          </div>
        </div>
      </header>
      <div className="app-layout">
        <aside className="side">
          <NavLink to="/app" end className={({ isActive }) => (isActive ? "active" : "")}>
            Overview
          </NavLink>
          <NavLink to="/app/account" className={({ isActive }) => (isActive ? "active" : "")}>
            Account
          </NavLink>
          <NavLink to="/app/splits" className={({ isActive }) => (isActive ? "active" : "")}>
            Revenue splits
          </NavLink>
          <NavLink to="/app/groups" className={({ isActive }) => (isActive ? "active" : "")}>
            Group settle-up
          </NavLink>
          <NavLink to="/app/visibility" className={({ isActive }) => (isActive ? "active" : "")}>
            Who sees what
          </NavLink>
          <div style={{ marginTop: 18 }} className="stack">
            <button
              className={`btn btn-small ${mode === "preview" ? "btn-soft" : "btn-ghost"}`}
              onClick={() => setMode("preview")}
            >
              Preview
            </button>
            <button
              className={`btn btn-small ${mode === "live" ? "btn-soft" : "btn-ghost"}`}
              onClick={() => setMode("live")}
            >
              Live
            </button>
            <p className="muted preview-note">
              {mode === "preview"
                ? "Preview signs a real payment on this device. No funds move."
                : "Live sends a real shielded payment on BNB Smart Chain."}
            </p>
            {account ? <p className="addr">{account.payAddress.slice(0, 18)}…</p> : null}
          </div>
        </aside>
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
