import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import * as Tooltip from "@radix-ui/react-tooltip";
import { useQuanta } from "../state/QuantaProvider";
import { Avatar, BrandMark } from "./ui";

export function ThemeToggle() {
  const { theme, toggleTheme } = useQuanta();
  return (
    <button className="icon-btn" onClick={toggleTheme} aria-label={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}>
      {theme === "light" ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5Z" />
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
        </svg>
      )}
    </button>
  );
}

export function MarketingShell() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div className="shell">
      <header className={`nav ${scrolled ? "is-scrolled" : ""}`}>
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
            <ThemeToggle />
            <NavLink to="/app" className="btn btn-primary">Open Quanta</NavLink>
          </div>
        </div>
      </header>
      <Outlet />
      <footer className="footer">
        <div className="wrap footer-grid">
          <div>
            <div className="brand" style={{ marginBottom: 12 }}><BrandMark /> Quanta</div>
            <p>Private payouts for people who share money. Built for the AnomaPay track on BNB Chain.</p>
          </div>
          <div>
            <h3>Product</h3>
            <NavLink to="/app">Open the app</NavLink>
            <a href="/#product">See the cashier</a>
            <a href="/#privacy">Who sees what</a>
          </div>
          <div>
            <h3>Learn</h3>
            <NavLink to="/docs">Docs</NavLink>
            <NavLink to="/docs/privacy">Privacy model</NavLink>
            <NavLink to="/docs/anomapay">AnomaPay</NavLink>
          </div>
          <div>
            <h3>Elsewhere</h3>
            <a href="https://anomapay.app" target="_blank" rel="noreferrer">AnomaPay</a>
            <a href="https://x.com/0xelegant" target="_blank" rel="noreferrer">X</a>
            <a href="https://github.com/ghbuilda/quanta" target="_blank" rel="noreferrer">GitHub</a>
          </div>
        </div>
        <div className="wrap footer-base">
          <span>Keys stay on this device. Preview signs locally and moves no funds.</span>
          <span>Quanta</span>
        </div>
      </footer>
    </div>
  );
}

export function LinkShell() {
  return (
    <div className="shell">
      <header className="nav">
        <div className="wrap nav-inner">
          <NavLink to="/" className="brand">
            <BrandMark />
            Quanta
          </NavLink>
          <div className="nav-actions">
            <ThemeToggle />
            <NavLink to="/app" className="btn btn-ghost">Open Quanta</NavLink>
          </div>
        </div>
      </header>
      <Outlet />
    </div>
  );
}

export function AppShell() {
  const { mode, setMode, account } = useQuanta();
  const [copied, setCopied] = useState(false);
  return (
    <Tooltip.Provider delayDuration={180}>
      <div className="shell">
        <header className="app-top">
          <div className="wrap-app nav-inner">
            <NavLink to="/" className="brand">
              <BrandMark />
              Quanta
            </NavLink>
            <div className="row">
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <div className="seg" role="group" aria-label="Payment mode">
                    <button className={mode === "preview" ? "on" : ""} onClick={() => setMode("preview")}>Preview</button>
                    <button className={mode === "live" ? "on" : ""} onClick={() => setMode("live")}>Live</button>
                  </div>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content className="tip" sideOffset={8}>
                    {mode === "preview" ? "Preview signs on this device. No funds move." : "Live sends a real private payment."}
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
              {account ? (
                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button className="icon-btn" aria-label="Account menu">
                      <Avatar name={account.displayName} size={28} />
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content className="menu-card" sideOffset={8} align="end" style={{ minWidth: 240 }}>
                      <div className="caption muted" style={{ marginBottom: 6 }}>{account.displayName}</div>
                      <div className="caption muted" style={{ marginBottom: 6 }}>Pay Address</div>
                      <div className="addr">{account.payAddress.slice(0, 12)}…{account.payAddress.slice(-6)}</div>
                      <DropdownMenu.Item
                        className="btn btn-ghost btn-small"
                        style={{ marginTop: 10, width: "100%" }}
                        onSelect={() => {
                          void navigator.clipboard.writeText(account.payAddress);
                          setCopied(true);
                          window.setTimeout(() => setCopied(false), 1200);
                        }}
                      >
                        {copied ? "Copied" : "Copy address"}
                      </DropdownMenu.Item>
                      <DropdownMenu.Item asChild>
                        <NavLink to="/app/account" className="btn btn-soft btn-small" style={{ marginTop: 8, width: "100%" }}>
                          Account
                        </NavLink>
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              ) : null}
              <ThemeToggle />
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
          </aside>
          <main className="app-main">
            <Outlet />
          </main>
        </div>
      </div>
    </Tooltip.Provider>
  );
}
