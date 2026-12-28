import { useId, useState, type ReactNode } from 'react';
import { useI18n } from '../i18n/context';
import type { Resource } from '../lib/useApi';
import { DataTable, ErrorState, Loading, type TableData } from './ui';
import './glass.css';

/** The numbers behind a drawing, one click away. The rows exist only while it is open. */
export function TableDetails({ table }: { table: TableData }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <details className="table-details" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{t.data.numbers}</summary>
      {open && <DataTable {...table} />}
    </details>
  );
}

interface PanelProps {
  /** what the panel says, not what it contains */
  title: string;
  help?: ReactNode;
  table?: TableData;
  children: ReactNode;
}

/** A supporting sheet: one statement, one drawing. */
export function Panel({ title, help, table, children }: PanelProps) {
  const titleId = useId();
  return (
    <section className="panel" aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      {help && <p className="panel-help">{help}</p>}
      <div className="panel-body">{children}</div>
      {table && <TableDetails table={table} />}
    </section>
  );
}

/** The panel of data that is still coming or that failed: same place, same height. */
export function PendingPanel({ title, resource, height = 280 }: { title: string; resource: Resource<unknown>; height?: number }) {
  return (
    <section className="panel" aria-label={title}>
      {resource.status === 'error' ? (
        <ErrorState error={resource.error} onRetry={resource.retry} height={height} />
      ) : (
        <Loading height={height} />
      )}
    </section>
  );
}
