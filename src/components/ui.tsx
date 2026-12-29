import { useEffect, useState, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { shortenAddress } from "../lib/money";

export const MEMBER_TONES = ["#3D4CFF", "#4B5568", "#7C86FF", "#3F6F8C", "#8A8A96"];

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function hashName(name: string): number {
  return Array.from(name).reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

export function Avatar({ name, size = 32, tone }: { name: string; size?: number; tone?: string }) {
  const color = tone ?? MEMBER_TONES[Math.abs(hashName(name || "Member")) % MEMBER_TONES.length];
  return (
    <span className="avatar" style={{ width: size, height: size, background: color, fontSize: Math.max(10, size * 0.32) }}>
      {initials(name || "Member")}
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
        {value ? shortenAddress(value, 6) : "No address yet"}
      </span>
      {value ? <CopyButton value={value} /> : null}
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
      {hint ? <span className="muted caption">{hint}</span> : null}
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
          style={{ width: `${(Math.max(part.weight, 0) / total) * 100}%`, background: MEMBER_TONES[index % MEMBER_TONES.length] }}
        />
      ))}
    </div>
  );
}

export function SplitRing({
  parts,
  totalLabel,
  size = 220,
}: {
  parts: { id: string; weight: number; tone?: string }[];
  totalLabel: string;
  size?: number;
}) {
  const total = parts.reduce((sum, part) => sum + Math.max(part.weight, 0), 0) || 1;
  let offset = 0;
  const radius = 78;
  const circ = 2 * Math.PI * radius;
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
        <circle cx="100" cy="100" r={radius} fill="none" stroke="var(--bg-soft)" strokeWidth="16" />
        {parts.map((part, index) => {
          const length = (Math.max(part.weight, 0) / total) * circ;
          const gap = parts.length > 1 ? 4 : 0;
          const dash = `${Math.max(length - gap, 0)} ${circ - Math.max(length - gap, 0)}`;
          const node = (
            <circle
              key={part.id}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={part.tone ?? MEMBER_TONES[index % MEMBER_TONES.length]}
              strokeWidth="16"
              strokeLinecap="butt"
              strokeDasharray={dash}
              strokeDashoffset={-offset}
              transform="rotate(-90 100 100)"
            />
          );
          offset += length;
          return node;
        })}
      </svg>
      <div className="ring-center">
        <strong>{totalLabel}</strong>
        <span>allocated</span>
      </div>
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
      <div className="empty-mark" aria-hidden="true" />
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
  wide,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!open) {
      const timer = window.setTimeout(onClose, 180);
      return () => window.clearTimeout(timer);
    }
  }, [open, onClose]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                className="sheet-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild>
              <motion.div
                className={`sheet ${wide ? "sheet-wide" : ""}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                <div className="sheet-head">
                  <Dialog.Title className="sheet-title">{title}</Dialog.Title>
                  <Dialog.Close className="icon-btn" aria-label="Close">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 6l12 12M18 6L6 18" />
                    </svg>
                  </Dialog.Close>
                </div>
                {children}
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

export function PrivateBadge() {
  return (
    <span className="pill pill-accent">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
        <rect x="5" y="11" width="14" height="9" rx="2" />
        <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      </svg>
      Private
    </span>
  );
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

export function SigningPulse({ label }: { label: string }) {
  return (
    <div className="signing-pulse" role="status">
      <motion.span
        className="signing-orb"
        animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
      />
      <div>
        <strong>{label}</strong>
        <p className="muted caption">Creating the shielded payment on this device.</p>
      </div>
    </div>
  );
}
