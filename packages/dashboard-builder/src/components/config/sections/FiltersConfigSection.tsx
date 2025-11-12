import React from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import { FormSelect, FormInput } from '../form';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '../shared';
import { FilterOperator } from '@dashboard/core';

/**
 * FiltersConfigSection - Refactored with react-hook-form
 *
 * Handles widget-level filter configuration
 */

const FILTER_OPERATORS = [
  { value: FilterOperator.EQUALS, label: 'Equals', description: 'Exact match' },
  { value: FilterOperator.NOT_EQUALS, label: 'Not Equals', description: 'Does not match' },
  { value: FilterOperator.CONTAINS, label: 'Contains', description: 'Text contains value' },
  { value: FilterOperator.NOT_CONTAINS, label: 'Not Contains', description: 'Text does not contain' },
  { value: FilterOperator.IN, label: 'In', description: 'In list of values' },
  { value: FilterOperator.NOT_IN, label: 'Not In', description: 'Not in list of values' },
  { value: FilterOperator.GREATER_THAN, label: 'Greater Than', description: '>' },
  { value: FilterOperator.LESS_THAN, label: 'Less Than', description: '<' },
  { value: FilterOperator.GREATER_THAN_OR_EQUAL, label: 'Greater or Equal', description: '>=' },
  { value: FilterOperator.LESS_THAN_OR_EQUAL, label: 'Less or Equal', description: '<=' },
  { value: FilterOperator.IS_NULL, label: 'Is Null', description: 'Value is empty' },
  { value: FilterOperator.IS_NOT_NULL, label: 'Is Not Null', description: 'Value is not empty' },
  { value: FilterOperator.BETWEEN, label: 'Between', description: 'Value in range' },
  { value: FilterOperator.STARTS_WITH, label: 'Starts With', description: 'Text starts with' },
  { value: FilterOperator.ENDS_WITH, label: 'Ends With', description: 'Text ends with' },
];

export const FiltersConfigSection: React.FC = () => {
  const { control, watch } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'filters',
  });

  const handleAddFilter = () => {
    append({
      id: `filter-${Date.now()}`,
      field: '',
      operator: FilterOperator.EQUALS,
      value: '',
      dataType: 'string',
      source: 'widget',
    });
  };

  return (
    <div className="filters-config-section space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Widget Filters</h3>
          <p className="text-sm text-muted-foreground">
            Add filters to limit the data shown in this widget
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddFilter}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
        >
          + Add Filter
        </button>
      </div>

      {/* Empty State */}
      {fields.length === 0 && (
        <Card>
          <CardBody className="py-12 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Filters</h4>
            <p className="text-sm text-gray-600 mb-4">
              Add filters to limit what data is shown in this widget
            </p>
            <button
              type="button"
              onClick={handleAddFilter}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
            >
              Add First Filter
            </button>
          </CardBody>
        </Card>
      )}

      {/* Filter List */}
      {fields.map((field, index) => {
        const operator = watch(`filters.${index}.operator`);
        const dataType = watch(`filters.${index}.dataType`);
        const requiresValue = ![FilterOperator.IS_NULL, FilterOperator.IS_NOT_NULL].includes(operator);

        return (
          <Card key={field.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Filter {index + 1}</CardTitle>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Remove
                </button>
              </div>
            </CardHeader>
            <CardBody className="space-y-4">
              <FormInput
                name={`filters.${index}.field`}
                label="Field Name"
                placeholder="e.g., status, severity, created_at"
                required
                helpText="The data field to filter on"
              />

              <FormSelect
                name={`filters.${index}.operator`}
                label="Operator"
                required
                options={FILTER_OPERATORS}
                helpText="How to compare the field value"
              />

              <FormSelect
                name={`filters.${index}.dataType`}
                label="Data Type"
                required
                options={[
                  { value: 'string', label: 'Text', description: 'String values' },
                  { value: 'number', label: 'Number', description: 'Numeric values' },
                  { value: 'date', label: 'Date', description: 'Date/time values' },
                  { value: 'boolean', label: 'Boolean', description: 'True/false values' },
                ]}
                helpText="Type of data being filtered"
              />

              {requiresValue && (
                <>
                  {dataType === 'boolean' ? (
                    <FormSelect
                      name={`filters.${index}.value`}
                      label="Value"
                      required
                      options={[
                        { value: 'true', label: 'True' },
                        { value: 'false', label: 'False' },
                      ]}
                    />
                  ) : dataType === 'number' ? (
                    <FormInput
                      name={`filters.${index}.value`}
                      type="number"
                      label="Value"
                      required
                      placeholder="e.g., 100"
                    />
                  ) : dataType === 'date' ? (
                    <FormInput
                      name={`filters.${index}.value`}
                      type="date"
                      label="Value"
                      required
                    />
                  ) : (
                    <FormInput
                      name={`filters.${index}.value`}
                      label="Value"
                      required
                      placeholder="e.g., active, critical"
                      helpText="The value to filter by (comma-separated for 'in' operator)"
                    />
                  )}
                </>
              )}
            </CardBody>
          </Card>
        );
      })}

      {/* Filter Tips */}
      {fields.length > 0 && (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
          <div className="flex gap-3">
            <div className="text-gray-600 flex-shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-gray-900 mb-1">Filter Tips</h4>
              <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
                <li>Filters are applied before the data is visualized</li>
                <li>Multiple filters are combined with AND logic</li>
                <li>For OR logic, use the "in" operator with comma-separated values</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
