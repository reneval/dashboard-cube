import React, { useState } from 'react';
import { Filter, FilterOperator, generateId } from '@dashboard/core';

interface FilterBuilderProps {
  filters: Filter[];
  availableFields: Array<{
    name: string;
    type: 'string' | 'number' | 'date' | 'boolean';
    label: string;
  }>;
  onChange: (filters: Filter[]) => void;
  onApply?: () => void;
  className?: string;
}

export const FilterBuilder: React.FC<FilterBuilderProps> = ({
  filters,
  availableFields,
  onChange,
  onApply,
  className = '',
}) => {
  const [localFilters, setLocalFilters] = useState<Filter[]>(filters);

  const handleAddFilter = () => {
    const newFilter: Filter = {
      id: generateId(),
      field: availableFields[0]?.name || '',
      operator: FilterOperator.EQUALS,
      value: '',
      dataType: availableFields[0]?.type || 'string',
    };
    const updated = [...localFilters, newFilter];
    setLocalFilters(updated);
    onChange(updated);
  };

  const handleUpdateFilter = (id: string, updates: Partial<Filter>) => {
    const updated = localFilters.map((f) =>
      f.id === id ? { ...f, ...updates } : f
    );
    setLocalFilters(updated);
    onChange(updated);
  };

  const handleRemoveFilter = (id: string) => {
    const updated = localFilters.filter((f) => f.id !== id);
    setLocalFilters(updated);
    onChange(updated);
  };

  const handleApply = () => {
    if (onApply) {
      onApply();
    }
  };

  return (
    <div className={`filter-builder bg-card border border-border rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h3 className="font-semibold text-foreground">Filters</h3>
        <button
          onClick={handleAddFilter}
          className="px-3 py-1.5 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
        >
          + Add Filter
        </button>
      </div>

      {/* Filter List */}
      <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
        {localFilters.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No filters applied. Click "Add Filter" to get started.
          </div>
        ) : (
          localFilters.map((filter) => (
            <FilterRow
              key={filter.id}
              filter={filter}
              availableFields={availableFields}
              onUpdate={(updates) => handleUpdateFilter(filter.id, updates)}
              onRemove={() => handleRemoveFilter(filter.id)}
            />
          ))
        )}
      </div>

      {/* Footer */}
      {onApply && localFilters.length > 0 && (
        <div className="flex items-center justify-end gap-2 p-4 border-t border-border">
          <button
            onClick={() => {
              setLocalFilters([]);
              onChange([]);
            }}
            className="px-4 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
          >
            Clear All
          </button>
          <button
            onClick={handleApply}
            className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
          >
            Apply Filters
          </button>
        </div>
      )}
    </div>
  );
};

interface FilterRowProps {
  filter: Filter;
  availableFields: Array<{
    name: string;
    type: 'string' | 'number' | 'date' | 'boolean';
    label: string;
  }>;
  onUpdate: (updates: Partial<Filter>) => void;
  onRemove: () => void;
}

const FilterRow: React.FC<FilterRowProps> = ({
  filter,
  availableFields,
  onUpdate,
  onRemove,
}) => {
  const selectedField = availableFields.find((f) => f.name === filter.field);
  const operators = getOperatorsForType(filter.dataType);

  const handleFieldChange = (fieldName: string) => {
    const field = availableFields.find((f) => f.name === fieldName);
    if (field) {
      const operatorOption = getOperatorsForType(field.type)[0];
      onUpdate({
        field: fieldName,
        dataType: field.type,
        operator: operatorOption?.value || 'equals',
        value: '',
      });
    }
  };

  return (
    <div className="flex items-start gap-2 p-3 bg-muted/50 rounded border border-border">
      {/* Field Selector */}
      <div className="flex-1">
        <select
          value={filter.field}
          onChange={(e) => handleFieldChange(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-border rounded bg-background"
        >
          {availableFields.map((field) => (
            <option key={field.name} value={field.name}>
              {field.label}
            </option>
          ))}
        </select>
      </div>

      {/* Operator Selector */}
      <div className="flex-1">
        <select
          value={filter.operator}
          onChange={(e) => onUpdate({ operator: e.target.value as FilterOperator })}
          className="w-full px-3 py-2 text-sm border border-border rounded bg-background"
        >
          {operators.map((op) => (
            <option key={op.value} value={op.value}>
              {op.label}
            </option>
          ))}
        </select>
      </div>

      {/* Value Input */}
      {!['is_null', 'is_not_null'].includes(filter.operator) && (
        <div className="flex-1">
          <FilterValueInput
            type={filter.dataType}
            value={filter.value}
            onChange={(value) => onUpdate({ value })}
          />
        </div>
      )}

      {/* Remove Button */}
      <button
        onClick={onRemove}
        className="p-2 text-destructive hover:bg-destructive/10 rounded transition-colors"
        title="Remove filter"
      >
        ×
      </button>
    </div>
  );
};

interface FilterValueInputProps {
  type: 'string' | 'number' | 'date' | 'boolean';
  value: any;
  onChange: (value: any) => void;
}

const FilterValueInput: React.FC<FilterValueInputProps> = ({ type, value, onChange }) => {
  const inputClasses = "w-full px-3 py-2 text-sm border border-border rounded bg-background";

  switch (type) {
    case 'number':
      return (
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className={inputClasses}
          placeholder="Enter number"
        />
      );

    case 'date':
      return (
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputClasses}
        />
      );

    case 'boolean':
      return (
        <select
          value={String(value)}
          onChange={(e) => onChange(e.target.value === 'true')}
          className={inputClasses}
        >
          <option value="true">True</option>
          <option value="false">False</option>
        </select>
      );

    case 'string':
    default:
      return (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputClasses}
          placeholder="Enter value"
        />
      );
  }
};

function getOperatorsForType(
  type: 'string' | 'number' | 'date' | 'boolean'
): Array<{ value: FilterOperator; label: string }> {
  const common = [
    { value: FilterOperator.EQUALS, label: 'Equals' },
    { value: FilterOperator.NOT_EQUALS, label: 'Not Equals' },
    { value: FilterOperator.IS_NULL, label: 'Is Null' },
    { value: FilterOperator.IS_NOT_NULL, label: 'Is Not Null' },
  ];

  const numeric = [
    { value: FilterOperator.GREATER_THAN, label: 'Greater Than' },
    { value: FilterOperator.LESS_THAN, label: 'Less Than' },
    { value: FilterOperator.GREATER_THAN_OR_EQUAL, label: 'Greater or Equal' },
    { value: FilterOperator.LESS_THAN_OR_EQUAL, label: 'Less or Equal' },
    { value: FilterOperator.BETWEEN, label: 'Between' },
  ];

  const string = [
    { value: FilterOperator.CONTAINS, label: 'Contains' },
    { value: FilterOperator.NOT_CONTAINS, label: 'Not Contains' },
    { value: FilterOperator.STARTS_WITH, label: 'Starts With' },
    { value: FilterOperator.ENDS_WITH, label: 'Ends With' },
    { value: FilterOperator.IN, label: 'In List' },
    { value: FilterOperator.NOT_IN, label: 'Not In List' },
  ];

  switch (type) {
    case 'number':
    case 'date':
      return [...common, ...numeric];
    case 'string':
      return [...common, ...string];
    case 'boolean':
      return common.slice(0, 2); // Only equals and not equals
    default:
      return common;
  }
}
