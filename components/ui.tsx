import type { ReactNode } from "react";
import { ArrowLeft, Plus } from "lucide-react";

type ButtonProps = {
  children: ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
};

export function Button({
  children,
  onClick,
  secondary = false,
  danger = false,
  disabled = false,
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`action ${secondary ? "secondary" : ""} ${danger ? "danger" : ""}`}
    >
      {children}
    </button>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  area?: boolean;
  required?: boolean;
};

export function Field({
  label,
  value,
  onChange,
  placeholder = "",
  area = false,
  required = false,
}: FieldProps) {
  return (
    <label className="field">
      <span>{label}{required ? " *" : ""}</span>
      {area ? (
        <textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      ) : (
        <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
      )}
    </label>
  );
}

export function Header({ title, back }: { title: string; back?: () => void }) {
  return (
    <div className="topbar">
      {back && <button className="back" onClick={back}><ArrowLeft size={19} /></button>}
      <b>{title}</b>
    </div>
  );
}

export function Center({
  title,
  desc,
  button,
  onClick,
}: {
  title: string;
  desc: string;
  button: string;
  onClick: () => void;
}) {
  return (
    <div className="empty">
      <div className="plus"><Plus size={28} /></div>
      <h2>{title}</h2>
      <p>{desc}</p>
      <Button onClick={onClick}>{button}</Button>
    </div>
  );
}

export function ConfirmModal({
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = true,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <h2>{title}</h2>
        <p>{description}</p>
        <Button danger={danger} onClick={onConfirm}>{confirmLabel}</Button>
        <Button secondary onClick={onCancel}>취소</Button>
      </div>
    </div>
  );
}
