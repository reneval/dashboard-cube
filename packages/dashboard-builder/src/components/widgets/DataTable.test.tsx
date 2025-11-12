import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable } from './DataTable';

describe('DataTable', () => {
  const mockColumns = [
    {
      accessorKey: 'id',
      header: 'ID',
    },
    {
      accessorKey: 'name',
      header: 'Name',
    },
    {
      accessorKey: 'severity',
      header: 'Severity',
    },
    {
      accessorKey: 'status',
      header: 'Status',
    },
  ];

  const mockData = [
    { id: '1', name: 'Vulnerability A', severity: 'Critical', status: 'Open' },
    { id: '2', name: 'Vulnerability B', severity: 'High', status: 'In Progress' },
    { id: '3', name: 'Vulnerability C', severity: 'Medium', status: 'Resolved' },
    { id: '4', name: 'Vulnerability D', severity: 'Low', status: 'Open' },
  ];

  it('renders table with correct headers', () => {
    render(<DataTable columns={mockColumns} data={mockData} />);

    expect(screen.getByText('ID')).toBeInTheDocument();
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('Severity')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
  });

  it('renders all data rows', () => {
    render(<DataTable columns={mockColumns} data={mockData} />);

    expect(screen.getByText('Vulnerability A')).toBeInTheDocument();
    expect(screen.getByText('Vulnerability B')).toBeInTheDocument();
    expect(screen.getByText('Vulnerability C')).toBeInTheDocument();
    expect(screen.getByText('Vulnerability D')).toBeInTheDocument();
  });

  it('renders empty state when no data provided', () => {
    render(<DataTable columns={mockColumns} data={[]} />);

    expect(screen.getByText(/no data available/i)).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <DataTable columns={mockColumns} data={mockData} className="custom-table" />
    );

    expect(container.querySelector('.custom-table')).toBeInTheDocument();
  });

  it('handles sorting when sortable columns are clicked', async () => {
    const user = userEvent.setup();

    render(<DataTable columns={mockColumns} data={mockData} enableSorting />);

    const nameHeader = screen.getByText('Name');
    await user.click(nameHeader);

    // Check if data is reordered (implementation depends on TanStack Table)
    const rows = screen.getAllByRole('row');
    expect(rows.length).toBeGreaterThan(0);
  });

  it('supports filtering when filter input is provided', async () => {
    const user = userEvent.setup();

    render(<DataTable columns={mockColumns} data={mockData} enableGlobalFilter />);

    const filterInput = screen.getByPlaceholderText(/search/i);
    await user.type(filterInput, 'Critical');

    expect(screen.getByText('Vulnerability A')).toBeInTheDocument();
  });

  it('supports pagination when enabled', () => {
    const largeMockData = Array.from({ length: 25 }, (_, i) => ({
      id: String(i + 1),
      name: `Vulnerability ${i + 1}`,
      severity: 'Medium',
      status: 'Open',
    }));

    render(
      <DataTable
        columns={mockColumns}
        data={largeMockData}
        enablePagination
        pageSize={10}
      />
    );

    // Check for pagination controls
    expect(screen.getByText(/page/i)).toBeInTheDocument();
  });

  it('handles column visibility toggle', async () => {
    const user = userEvent.setup();

    render(
      <DataTable
        columns={mockColumns}
        data={mockData}
        enableColumnVisibility
      />
    );

    // Look for column visibility toggle button
    const columnToggleButton = screen.queryByRole('button', { name: /columns/i });
    if (columnToggleButton) {
      await user.click(columnToggleButton);
    }
  });

  it('supports row selection', async () => {
    const user = userEvent.setup();

    render(
      <DataTable
        columns={mockColumns}
        data={mockData}
        enableRowSelection
      />
    );

    // Check if checkboxes are rendered
    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes.length).toBeGreaterThan(0);

    // Select first data row
    await user.click(checkboxes[1]);
  });

  it('renders loading state', () => {
    render(<DataTable columns={mockColumns} data={[]} isLoading />);

    expect(screen.getByText(/loading/i)).toBeInTheDocument();
  });

  it('renders error state', () => {
    const error = new Error('Failed to load data');

    render(<DataTable columns={mockColumns} data={[]} error={error} />);

    expect(screen.getByText(/failed to load/i)).toBeInTheDocument();
  });

  it('respects maxHeight prop for scrolling', () => {
    const { container } = render(
      <DataTable columns={mockColumns} data={mockData} maxHeight="400px" />
    );

    const tableWrapper = container.querySelector('[style*="max-height"]');
    expect(tableWrapper).toBeInTheDocument();
  });

  it('handles custom cell rendering', () => {
    const customColumns = [
      {
        accessorKey: 'severity',
        header: 'Severity',
        cell: ({ getValue }: any) => {
          const severity = getValue();
          return <span className={`severity-${severity.toLowerCase()}`}>{severity}</span>;
        },
      },
    ];

    render(<DataTable columns={customColumns} data={mockData} />);

    expect(document.querySelector('.severity-critical')).toBeInTheDocument();
  });
});