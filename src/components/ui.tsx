import { useState, type ReactNode } from "react";
import { shortenAddress } from "../lib/money";

const TONES = ["#3D4CFF", "#4B5568", "#6D5EF5", "#3F6F8C", "#5C6B4A"];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function hashName(name: string): number {
  return Array.from(name).reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const tone = TONES[Math.abs(hashName(name)) % TONES.length];
  return (
    <span className="avatar" style={{ width: size, height: size, background: tone, fontSize: size * 0.34 }}>
      {initials(name)}
    </span>
  );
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
        {shortenAddress(value, 6)}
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
  return <div className={`banner ${tone === "warn" ? "banner-warn" : ""}`}>{children}</div>;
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
          aria-label={label}
        />
        <span className="amount-suffix">{suffix}</span>
      </span>
      {hint ? <span className="muted" style={{ fontSize: 13 }}>{hint}</span> : null}
    </label>
  );
}

export function SplitBar({ parts }: { parts: { id: string; weight: number }[] }) {
  const total = parts.reduce((sum, part) => sum + Math.max(part.weight, 0), 0) || 1;
  return (
    <div className="split-bar" aria-hidden="true">
      {parts.map((part, index) => (
        <span
          key={part.id}
          className={`tone-${index % 5}`}
          style={{ width: `${(Math.max(part.weight, 0) / total) * 100}%` }}
        />
      ))}
    </div>
  );
}

export function SplitRing({ parts }: { parts: { id: string; weight: number }[] }) {
  const total = parts.reduce((sum, part) => sum + Math.max(part.weight, 0), 0) || 1;
  let offset = 0;
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  return (
    <div className="ring-wrap">
      <svg width="120" height="120" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--bg-soft)" strokeWidth="10" />
        {parts.map((part, index) => {
          const length = (Math.max(part.weight, 0) / total) * circ;
          const dash = `${length} ${circ - length}`;
          const node = (
            <circle
              key={part.id}
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={index % 2 === 0 ? "var(--accent)" : "var(--ink)"}
              strokeWidth="10"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90 60 60)"
            />
          );
          offset += length;
          return node;
        })}
      </svg>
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
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 style={{ fontSize: 22 }}>{title}</h2>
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

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
