import React, { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
} from '@tanstack/react-table';
import type { TableData } from '@dashboard/core';

interface DataTableProps {
  data: TableData;
  onPageChange?: (page: number) => void;
  onSortChange?: (sorting: SortingState) => void;
  onFilterChange?: (filters: ColumnFiltersState) => void;
  className?: string;
}

export const DataTable: React.FC<DataTableProps> = React.memo(({
  data,
  onPageChange,
  onSortChange,
  onFilterChange,
  className = '',
}) => {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: data.page || 0,
    pageSize: data.pageSize || 50,
  });

  // Convert columns to TanStack column definitions
  const columns = useMemo<ColumnDef<any>[]>(
    () => {
      return data.columns.map((col) => {
        const columnKey = col.name;
        const header = col.name
          .replace(/([A-Z])/g, ' $1')
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase());

        return {
          // Use accessorFn to access properties with dots in their names
          // TanStack Table interprets dots in accessorKey as nested paths,
          // but Cube.js returns flat keys like "assets.type"
          accessorFn: (row: any) => row[columnKey],
          id: columnKey, // Required when using accessorFn
          header,
          cell: (info) => {
            const value = info.getValue();
            return formatCellValue(value, col.type, col.format);
          },
          enableSorting: true,
          enableColumnFilter: true,
        };
      });
    },
    [data.columns]
  );

  const table = useReactTable({
    data: data.rows,
    columns,
    state: {
      sorting,
      columnFilters,
      pagination,
    },
    onSortingChange: (updater) => {
      setSorting(updater);
      if (onSortChange && typeof updater === 'function') {
        onSortChange(updater(sorting));
      }
    },
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater);
      if (onFilterChange && typeof updater === 'function') {
        onFilterChange(updater(columnFilters));
      }
    },
    onPaginationChange: (updater) => {
      const newPagination = typeof updater === 'function' ? updater(pagination) : updater;
      setPagination(newPagination);
      if (onPageChange) {
        onPageChange(newPagination.pageIndex);
      }
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
    pageCount: Math.ceil(data.totalRows / (data.pageSize || 50)),
  });

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Table */}
      <div className="flex-1 overflow-auto border border-border rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-muted sticky top-0 z-10">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-4 py-3 text-left font-medium text-foreground"
                  >
                    {header.isPlaceholder ? null : (
                      <div
                        className={
                          header.column.getCanSort()
                            ? 'cursor-pointer select-none flex items-center gap-2'
                            : ''
                        }
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {header.column.getIsSorted() && (
                          <span className="text-xs">
                            {header.column.getIsSorted() === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No data available
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-border hover:bg-muted/50 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 text-sm">
        <div className="text-muted-foreground">
          Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
          {Math.min(
            (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
            data.totalRows
          )}{' '}
          of {data.totalRows} results
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => table.setPageIndex(0)}
            disabled={!table.getCanPreviousPage()}
            className="px-3 py-1 border border-border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ««
          </button>
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="px-3 py-1 border border-border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          >
            «
          </button>
          <span className="px-3 py-1">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="px-3 py-1 border border-border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          >
            »
          </button>
          <button
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            disabled={!table.getCanNextPage()}
            className="px-3 py-1 border border-border rounded hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
          >
            »»
          </button>
        </div>
      </div>
    </div>
  );
});

function formatCellValue(value: any, type?: string, format?: string): React.ReactNode {
  if (value === null || value === undefined) {
    return <span className="text-muted-foreground">—</span>;
  }

  switch (type) {
    case 'date':
      return new Date(value).toLocaleDateString();
    case 'number':
      return typeof value === 'number' ? value.toLocaleString() : value;
    case 'boolean':
      return value ? (
        <span className="text-green-600">✓</span>
      ) : (
        <span className="text-red-600">✗</span>
      );
    default:
      return String(value);
  }
}
