import { NavLink, Outlet } from "react-router-dom";
import { useQuanta } from "../state/QuantaProvider";
import { BrandMark } from "./ui";

export function MarketingShell() {
  const { theme, toggleTheme } = useQuanta();
  return (
    <div className="shell">
      <header className="nav">
        <div className="wrap nav-inner">
          <NavLink to="/" className="brand">
            <BrandMark />
            Quanta
          </NavLink>
          <nav className="nav-links">
            <a href="/#product">Product</a>
            <a href="/#privacy">Privacy</a>
            <NavLink to="/docs">Docs</NavLink>
          </nav>
          <div className="nav-actions">
            <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "light" ? "Dark" : "Light"}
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
          <span>Quanta. Private payouts for people who share money.</span>
          <div className="row">
            <a href="https://x.com/0xelegant" target="_blank" rel="noreferrer">X</a>
            <a href="https://github.com/ghbuilda/quanta" target="_blank" rel="noreferrer">GitHub</a>
            <NavLink to="/docs">Docs</NavLink>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function AppShell() {
  const { theme, toggleTheme, mode, setMode, account } = useQuanta();
  return (
    <div className="shell">
      <header className="app-top">
        <div className="wrap-app nav-inner">
          <NavLink to="/" className="brand">
            <BrandMark />
            Quanta
          </NavLink>
          <div className="row">
            <button className="btn btn-ghost btn-small" onClick={() => setMode(mode === "preview" ? "live" : "preview")}>
              {mode === "preview" ? "Preview" : "Live"}
            </button>
            {account ? <span className="pill">{account.payAddress.slice(0, 6)}…</span> : null}
            <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle theme">
              {theme === "light" ? "Dark" : "Light"}
            </button>
          </div>
        </div>
      </header>
      <div className="app-shell wrap-app">
        <aside className="rail">
          <NavLink to="/app" end className={({ isActive }) => (isActive ? "active" : "")}>Home</NavLink>
          <NavLink to="/app/splits" className={({ isActive }) => (isActive ? "active" : "")}>Splits</NavLink>
          <NavLink to="/app/groups" className={({ isActive }) => (isActive ? "active" : "")}>Groups</NavLink>
          <NavLink to="/app/visibility" className={({ isActive }) => (isActive ? "active" : "")}>Who sees what</NavLink>
          <NavLink to="/app/account" className={({ isActive }) => (isActive ? "active" : "")}>Account</NavLink>
          <div className="stack" style={{ marginTop: 20, padding: "0 8px" }}>
            <button className={`btn btn-small ${mode === "preview" ? "btn-soft" : "btn-ghost"}`} onClick={() => setMode("preview")}>
              Preview
            </button>
            <button className={`btn btn-small ${mode === "live" ? "btn-soft" : "btn-ghost"}`} onClick={() => setMode("live")}>
              Live
            </button>
            <p className="muted" style={{ fontSize: 12, margin: 0 }}>
              {mode === "preview" ? "Preview signs on this device. No funds move." : "Live sends a real private payment."}
            </p>
          </div>
        </aside>
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
