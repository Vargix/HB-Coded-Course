import type { ReactNode } from "react";

export type Column<T> = { key: string; label: string; cell: (row: T) => ReactNode };

type Props<T> = {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  /** Rows whose first cell holds a stretched link or button. */
  interactive?: boolean;
  selectedKey?: string;
};

/** A table on wide screens and a list of cards on narrow ones. */
export function DataTable<T>({ caption, columns, rows, rowKey, interactive, selectedKey }: Props<T>) {
  return (
    <table className="data-table" role="table">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup">
        <tr role="row">
          {columns.map((c) => (
            <th key={c.key} scope="col" role="columnheader">
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map((row) => {
          const key = rowKey(row);
          return (
            <tr key={key} role="row" data-interactive={interactive || undefined} data-selected={key === selectedKey || undefined}>
              {columns.map((c) => (
                <td key={c.key} role="cell" data-label={c.label}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Makes the whole table row clickable from its first cell. */
export const stretched = "text-start font-medium text-accent underline-offset-4 hover:underline after:absolute after:inset-0";
