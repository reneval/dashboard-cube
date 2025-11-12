import React from 'react';
import { useFormContext, useFieldArray } from 'react-hook-form';
import { FormSelect, FormInput } from '../form';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '../shared';

/**
 * InteractionsConfigSection - Refactored with react-hook-form
 *
 * Handles widget interaction configuration (click, hover, drill-down)
 */

export const InteractionsConfigSection: React.FC = () => {
  const { control, watch } = useFormContext();
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'interactions',
  });

  const handleAddInteraction = () => {
    append({
      type: 'click',
      action: 'filter',
      target: '',
      parameters: {},
    });
  };

  return (
    <div className="interactions-config-section space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-foreground mb-1">Widget Interactions</h3>
          <p className="text-sm text-muted-foreground">
            Define what happens when users interact with this widget
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddInteraction}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
        >
          + Add Interaction
        </button>
      </div>

      {/* Empty State */}
      {fields.length === 0 && (
        <Card>
          <CardBody className="py-12 text-center">
            <div className="text-6xl mb-4">🔗</div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Interactions</h4>
            <p className="text-sm text-gray-600 mb-4">
              Add interactions to make your widget respond to user actions
            </p>
            <button
              type="button"
              onClick={handleAddInteraction}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 transition-colors"
            >
              Add First Interaction
            </button>
          </CardBody>
        </Card>
      )}

      {/* Interaction List */}
      {fields.map((field, index) => {
        const action = watch(`interactions.${index}.action`);

        return (
          <Card key={field.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Interaction {index + 1}</CardTitle>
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
              <FormSelect
                name={`interactions.${index}.type`}
                label="Trigger Event"
                required
                options={[
                  { value: 'click', label: 'Click', description: 'When user clicks on widget' },
                  { value: 'hover', label: 'Hover', description: 'When user hovers over widget' },
                  { value: 'select', label: 'Select', description: 'When user selects data' },
                ]}
                helpText="What user action triggers this interaction"
              />

              <FormSelect
                name={`interactions.${index}.action`}
                label="Action"
                required
                options={[
                  {
                    value: 'filter',
                    label: 'Filter Other Widgets',
                    description: 'Update filters on other widgets',
                  },
                  {
                    value: 'navigate',
                    label: 'Navigate to URL',
                    description: 'Open a new page or dashboard',
                  },
                  {
                    value: 'highlight',
                    label: 'Highlight Data',
                    description: 'Highlight related data in other widgets',
                  },
                  {
                    value: 'drill-down',
                    label: 'Drill Down',
                    description: 'Show more detailed data',
                  },
                ]}
                helpText="What happens when the interaction is triggered"
              />

              {action === 'filter' && (
                <FormInput
                  name={`interactions.${index}.target`}
                  label="Target Widget IDs"
                  required
                  placeholder="e.g., widget-2, widget-3"
                  helpText="Comma-separated list of widget IDs to filter"
                />
              )}

              {action === 'navigate' && (
                <FormInput
                  name={`interactions.${index}.parameters.url`}
                  label="Navigation URL"
                  required
                  placeholder="e.g., /dashboard/details?id={{value}}"
                  helpText="URL to navigate to (use {{value}} for clicked value)"
                />
              )}

              {action === 'drill-down' && (
                <FormInput
                  name={`interactions.${index}.parameters.dimension`}
                  label="Drill-Down Dimension"
                  required
                  placeholder="e.g., product_id, category"
                  helpText="Dimension to drill down into"
                />
              )}
            </CardBody>
          </Card>
        );
      })}

      {/* Interaction Tips */}
      {fields.length > 0 && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
          <div className="flex gap-3">
            <div className="text-blue-600 flex-shrink-0">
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
              <h4 className="text-sm font-semibold text-blue-900 mb-1">Interaction Tips</h4>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Use filter actions to create linked dashboards</li>
                <li>Navigate actions can use templates like {'{{value}}'} for dynamic URLs</li>
                <li>Hover interactions should be subtle to avoid overwhelming users</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
