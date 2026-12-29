import { useState, type ReactNode } from "react";
import { shortenAddress } from "../lib/money";

const AVATAR_TONES = ["#0e6b62", "#3d6b8c", "#8a5a2b", "#6b4c7a", "#2f6b4f", "#8c3d4a"];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const tone = AVATAR_TONES[Math.abs(hashName(name)) % AVATAR_TONES.length];
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, background: tone, fontSize: size * 0.34 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

function hashName(name: string): number {
  return Array.from(name).reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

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

export function AmountField({
  label,
  value,
  onChange,
  suffix,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suffix: string;
  hint?: string;
}) {
  return (
    <label className="amount-field">
      <span className="amount-field-label">{label}</span>
      <span className="amount-field-box">
        <input
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/[^\d.,]/g, ""))}
          onBlur={() => onChange(formatAmountInput(value))}
          aria-label={label}
        />
        <span className="amount-suffix">{suffix}</span>
      </span>
      {hint ? <span className="amount-hint">{hint}</span> : null}
    </label>
  );
}

export function formatAmountInput(value: string): string {
  const cleaned = value.replace(/,/g, "").trim();
  if (!cleaned) return "";
  const [whole, fraction] = cleaned.split(".");
  const wholeNumber = Number(whole || "0");
  if (!Number.isFinite(wholeNumber)) return value;
  const formatted = wholeNumber.toLocaleString("en-US");
  return fraction !== undefined ? `${formatted}.${fraction}` : formatted;
}

export function SplitBar({
  parts,
}: {
  parts: { id: string; label: string; weight: number }[];
}) {
  const total = parts.reduce((sum, part) => sum + Math.max(part.weight, 0), 0) || 1;
  return (
    <div className="split-bar" role="img" aria-label="Split of the payout">
      {parts.map((part, index) => (
        <span
          key={part.id}
          className={`split-bar-seg tone-${index % 5}`}
          style={{ width: `${(Math.max(part.weight, 0) / total) * 100}%` }}
          title={`${part.label}`}
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state card">
      <div className="empty-mark">Q</div>
      <h3>{title}</h3>
      <p className="muted">{body}</p>
      {action}
    </div>
  );
}

export function Sheet({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="btn btn-ghost btn-small" onClick={onClose}>
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function PrivateBadge() {
  return <span className="pill pill-accent">Private</span>;
}
