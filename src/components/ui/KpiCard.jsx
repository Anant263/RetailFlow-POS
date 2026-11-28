import React from 'react';

export default function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'default',
}) {
  const toneClasses = {
    default: 'bg-[var(--bg-subtle)] text-[var(--color-primary)]',
    success: 'bg-[var(--badge-success-bg)] text-[var(--badge-success-text)]',
    warning: 'bg-[var(--badge-warn-bg)] text-[var(--badge-warn-text)]',
    danger: 'bg-[var(--badge-danger-bg)] text-[var(--badge-danger-text)]',
  };

  return (
    <article className="rf-card bg-card border border-borderc rounded-xl p-5 shadow-sm transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-mutedtext">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-maintext font-tabular">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-mutedtext truncate">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
              toneClasses[tone] || toneClasses.default
            }`}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </article>
  );
}
