import { useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/**
 * Accessible semantic sortable <table> following Modern Web Guidance:
 * - Keyboard-scrollable wrapper with role="region", tabindex="0", and aria-labelledby.
 * - Native <button type="button"> inside <th scope="col"> with aria-sort on the <th>.
 */
export default function SortableTable({
  caption,
  columns,
  rows,
  initialSortKey = null,
  initialDirection = 'ascending',
  getRowKey = (row, idx) => row.id || idx,
  emptyContent = null,
}) {
  const captionId = useId();
  const [sortKey, setSortKey] = useState(initialSortKey);
  const [direction, setDirection] = useState(initialDirection);

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return rows;
    const factor = direction === 'ascending' ? 1 : -1;

    return [...rows].sort((a, b) => {
      const valA = col.sortValue ? col.sortValue(a) : a[col.key];
      const valB = col.sortValue ? col.sortValue(b) : b[col.key];

      if (col.type === 'number') {
        return factor * ((Number(valA) || 0) - (Number(valB) || 0));
      }
      return factor * collator.compare(String(valA ?? ''), String(valB ?? ''));
    });
  }, [rows, columns, sortKey, direction]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setDirection((prev) => (prev === 'ascending' ? 'descending' : 'ascending'));
    } else {
      setSortKey(key);
      setDirection('ascending');
    }
  };

  if (!rows.length && emptyContent) {
    return emptyContent;
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="overflow-x-auto rounded-2xl border border-[#E2DACB] bg-white shadow-xs"
    >
      <table className="w-full min-w-[680px] border-collapse text-left text-sm">
        <caption id={captionId} className="visually-hidden">
          {caption}
        </caption>
        <thead className="bg-[#FAF8F3] border-b border-[#E2DACB]">
          <tr>
            {columns.map((col) => {
              const isSorted = sortKey === col.key;
              return (
                <th
                  key={col.key}
                  scope="col"
                  aria-sort={isSorted ? direction : undefined}
                  className={`text-xs font-semibold uppercase tracking-wider text-[#526258] ${
                    col.sortable ? 'p-0' : 'px-4 py-3.5'
                  } ${col.align === 'right' ? 'text-right' : ''}`}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      aria-description="Sortable"
                      className={`flex w-full items-center gap-1.5 px-4 py-3.5 text-left font-semibold uppercase tracking-wider text-[#37483D] hover:bg-[#F2ECE0] hover:text-[#1B4332] transition-colors ${
                        col.align === 'right' ? 'justify-end' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      {isSorted ? (
                        direction === 'ascending' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-[#1B4332]" aria-hidden="true" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-45" aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EFE9DC]">
          {sortedRows.map((row, idx) => (
            <tr
              key={getRowKey(row, idx)}
              className="hover:bg-[#FAF8F3]/70 transition-colors"
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-4 py-3.5 align-middle ${
                    col.align === 'right' ? 'text-right' : ''
                  } ${col.cellClassName || ''}`}
                >
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="visually-hidden" role="status">
        {sortKey
          ? `Sorted by ${columns.find((c) => c.key === sortKey)?.label}, ${direction}, ${sortedRows.length} rows.`
          : ''}
      </p>
    </div>
  );
}
