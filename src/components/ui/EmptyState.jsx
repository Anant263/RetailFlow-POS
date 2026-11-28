import React from 'react';
import { PackageSearch } from 'lucide-react';

export default function EmptyState({
  icon: Icon = PackageSearch,
  title = 'No matching records found',
  description = 'Try adjusting your search query or active filters.',
  actionLabel,
  onAction,
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4 rounded-xl border border-dashed border-borderc bg-subtle/50">
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full bg-card border border-borderc text-mutedtext mb-3"
        aria-hidden="true"
      >
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-sm font-semibold text-maintext">{title}</h3>
      <p className="mt-1 max-w-sm text-xs text-mutedtext">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-primary-contrast hover:bg-primary-hover transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
