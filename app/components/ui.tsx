"use client";

import { NODE_META, NODE_ORDER } from "./graph-style";

export function RiskMeter({ score }: { score: number }) {
  const color = score >= 55 ? "#E06C5E" : score >= 30 ? "#E0A34E" : "#4FB0A5";
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="font-mono text-[11px] tabular-nums" style={{ color }}>
        {score}
      </span>
    </div>
  );
}

export function EntityDot({ type }: { type: keyof typeof NODE_META }) {
  return (
    <span
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ background: NODE_META[type].color }}
    />
  );
}

export function Legend() {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {NODE_ORDER.map((t) => (
        <span key={t} className="flex items-center gap-1.5 text-[11px] text-muted">
          <EntityDot type={t} />
          {NODE_META[t].label}
        </span>
      ))}
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-muted">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-line border-t-fg" />
      {label && <p className="text-sm">{label}</p>}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
      <p className="text-sm font-medium text-fg">{title}</p>
      {hint && <p className="max-w-xs text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorState({
  title,
  detail,
  hint,
  onRetry,
}: {
  title: string;
  detail?: string;
  hint?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/15 text-danger">
        !
      </div>
      <p className="text-sm font-medium text-fg">{title}</p>
      {hint && <p className="max-w-sm text-xs text-muted">{hint}</p>}
      {detail && (
        <p className="max-w-sm break-words font-mono text-[10px] text-muted/70">{detail}</p>
      )}
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-1 rounded-md border border-line px-3 py-1.5 text-xs text-fg transition hover:bg-panel2"
        >
          Try again
        </button>
      )}
    </div>
  );
}
