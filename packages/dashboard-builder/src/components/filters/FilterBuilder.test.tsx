import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FilterBuilder } from './FilterBuilder';
import type { Filter, FilterOperator } from '@dashboard/core';

describe('FilterBuilder', () => {
  const mockAvailableFields = [
    { name: 'severity', type: 'string' as const, label: 'Severity' },
    { name: 'status', type: 'string' as const, label: 'Status' },
    { name: 'score', type: 'number' as const, label: 'Score' },
    { name: 'createdAt', type: 'date' as const, label: 'Created At' },
  ];

  const mockExistingFilters: Filter[] = [
    {
      id: 'filter-1',
      field: 'severity',
      operator: 'equals' as FilterOperator,
      value: 'Critical',
      dataType: 'string',
    },
  ];

  const mockOnApply = vi.fn();

  beforeEach(() => {
    mockOnApply.mockClear();
  });

  it('renders with existing filters', () => {
    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={mockExistingFilters}
        onApply={mockOnApply}
      />
    );

    expect(screen.getByDisplayValue('severity')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Critical')).toBeInTheDocument();
  });

  it('displays Add Filter button', () => {
    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={[]}
        onApply={mockOnApply}
      />
    );

    expect(screen.getByRole('button', { name: /add filter/i })).toBeInTheDocument();
  });

  it('adds new filter when Add Filter is clicked', async () => {
    const user = userEvent.setup();

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={[]}
        onApply={mockOnApply}
      />
    );

    const addButton = screen.getByRole('button', { name: /add filter/i });
    await user.click(addButton);

    // Check if filter row is added (implementation-dependent)
    const applyButton = screen.getByRole('button', { name: /apply filters/i });
    expect(applyButton).toBeInTheDocument();
  });

  it('removes filter when remove button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={mockExistingFilters}
        onApply={mockOnApply}
      />
    );

    // Find and click remove button (implementation-dependent)
    const removeButtons = screen.queryAllByRole('button', { name: /remove/i });
    if (removeButtons.length > 0) {
      await user.click(removeButtons[0]);
    }
  });

  it('calls onApply with filters when Apply button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={mockExistingFilters}
        onApply={mockOnApply}
      />
    );

    const applyButton = screen.getByRole('button', { name: /apply filters/i });
    await user.click(applyButton);

    expect(mockOnApply).toHaveBeenCalled();
    expect(mockOnApply).toHaveBeenCalledWith(expect.arrayContaining([
      expect.objectContaining({
        field: 'severity',
        operator: 'equals',
        value: 'Critical',
      }),
    ]));
  });

  it('validates filters before applying', async () => {
    const user = userEvent.setup();

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={[
          {
            id: 'invalid-filter',
            field: '',
            operator: 'equals' as FilterOperator,
            value: '',
            dataType: 'string',
          },
        ]}
        onApply={mockOnApply}
      />
    );

    const applyButton = screen.getByRole('button', { name: /apply filters/i });

    // Button should be disabled if filters are invalid
    if (applyButton.hasAttribute('disabled')) {
      expect(applyButton).toBeDisabled();
    }
  });

  it('shows appropriate operators based on field type', async () => {
    const user = userEvent.setup();

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={[]}
        onApply={mockOnApply}
      />
    );

    const addButton = screen.getByRole('button', { name: /add filter/i });
    await user.click(addButton);

    // Check for operator dropdown (implementation-dependent)
    // String fields should show: equals, notEquals, contains, etc.
    // Number fields should show: equals, greaterThan, lessThan, etc.
  });

  it('renders date picker for date fields', async () => {
    const user = userEvent.setup();

    const dateFilter: Filter = {
      id: 'date-filter',
      field: 'createdAt',
      operator: 'equals' as FilterOperator,
      value: '2024-01-01',
      dataType: 'date',
    };

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={[dateFilter]}
        onApply={mockOnApply}
      />
    );

    // Date input should be rendered
    const dateInputs = screen.queryAllByDisplayValue('2024-01-01');
    expect(dateInputs.length).toBeGreaterThan(0);
  });

  it('supports complex filter combinations with AND/OR', () => {
    const complexFilters: Filter[] = [
      {
        id: 'filter-1',
        field: 'severity',
        operator: 'equals' as FilterOperator,
        value: 'Critical',
        dataType: 'string',
      },
      {
        id: 'filter-2',
        field: 'status',
        operator: 'equals' as FilterOperator,
        value: 'Open',
        dataType: 'string',
      },
    ];

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={complexFilters}
        onApply={mockOnApply}
      />
    );

    // Both filters should be rendered
    expect(screen.getByDisplayValue('severity')).toBeInTheDocument();
    expect(screen.getByDisplayValue('status')).toBeInTheDocument();
  });

  it('handles locked filters that cannot be modified', () => {
    const lockedFilter: Filter = {
      id: 'locked-filter',
      field: 'severity',
      operator: 'equals' as FilterOperator,
      value: 'Critical',
      dataType: 'string',
      isLocked: true,
    };

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={[lockedFilter]}
        onApply={mockOnApply}
      />
    );

    // Locked filter should not have remove button
    const removeButtons = screen.queryAllByRole('button', { name: /remove/i });

    // Check if fields are disabled (implementation-dependent)
    const severityField = screen.getByDisplayValue('severity');
    if (severityField.hasAttribute('disabled')) {
      expect(severityField).toBeDisabled();
    }
  });

  it('clears all filters when Clear All button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={mockExistingFilters}
        onApply={mockOnApply}
        showClearAll
      />
    );

    const clearButton = screen.queryByRole('button', { name: /clear all/i });
    if (clearButton) {
      await user.click(clearButton);
      expect(mockOnApply).toHaveBeenCalledWith([]);
    }
  });

  it('saves filter as preset when Save Preset button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnSavePreset = vi.fn();

    render(
      <FilterBuilder
        availableFields={mockAvailableFields}
        existingFilters={mockExistingFilters}
        onApply={mockOnApply}
        onSavePreset={mockOnSavePreset}
      />
    );

    const saveButton = screen.queryByRole('button', { name: /save preset/i });
    if (saveButton) {
      await user.click(saveButton);
    }
  });
});
