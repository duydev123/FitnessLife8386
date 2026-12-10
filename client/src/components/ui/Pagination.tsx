import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  labels: {
    navigation: string;
    previous: string;
    next: string;
    pageOf: (page: number, pageCount: number) => string;
  };
}

export function Pagination({ page, pageCount, onPageChange, labels }: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav aria-label={labels.navigation} className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
      <button
        type="button"
        aria-label={labels.previous}
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border px-3 text-body-sm text-on-background disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ChevronLeft size={15} aria-hidden="true" />
        {labels.previous}
      </button>
      <span className="text-body-sm text-muted" aria-live="polite">{labels.pageOf(page + 1, pageCount)}</span>
      <button
        type="button"
        aria-label={labels.next}
        disabled={page >= pageCount - 1}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex min-h-9 items-center gap-1 rounded-md border border-border px-3 text-body-sm text-on-background disabled:cursor-not-allowed disabled:opacity-50"
      >
        {labels.next}
        <ChevronRight size={15} aria-hidden="true" />
      </button>
    </nav>
  );
}
