import { useState, type ReactNode } from "react";
import { shortenAddress } from "../lib/money";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-ghost btn-small"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}

export function AddressLine({ value }: { value: string }) {
  return (
    <div className="copyable">
      <span className="addr" title={value}>
        {shortenAddress(value, 8)}
      </span>
      <CopyButton value={value} />
    </div>
  );
}

export function Banner({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "warn" | "ok";
}) {
  return (
    <div className={`banner ${tone === "warn" ? "banner-warn" : ""} ${tone === "ok" ? "banner-ok" : ""}`}>
      {children}
    </div>
  );
}

export function Skeleton({ width = "100%" }: { width?: string }) {
  return <div className="skel" style={{ width }} />;
}
