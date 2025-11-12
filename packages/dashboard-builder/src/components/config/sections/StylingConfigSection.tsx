import React from 'react';
import { useFormContext } from 'react-hook-form';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '../shared';
import { FieldGenerator, stylingSectionFields } from '../generator';

/**
 * StylingConfigSection - Hybrid auto-generation + manual components
 *
 * Handles widget styling: typography, colors, layout, custom CSS
 * Uses FieldGenerator for simple fields, manual rendering for complex inputs (CSS editor)
 *
 * BEFORE: 178 lines with manual field rendering
 * AFTER: 90 lines with hybrid approach (~50% reduction)
 */

export const StylingConfigSection: React.FC = () => {
  const { register } = useFormContext();

  return (
    <div className="styling-config-section space-y-6">
      {/* Section Header */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-1">Styling</h3>
        <p className="text-sm text-muted-foreground">
          Customize the appearance of your widget
        </p>
      </div>

      {/* Typography & Colors - Auto-generated */}
      <Card>
        <CardHeader>
          <CardTitle>Colors & Typography</CardTitle>
          <CardDescription>Configure visual styling for your widget</CardDescription>
        </CardHeader>
        <CardBody>
          <FieldGenerator fields={stylingSectionFields} />
        </CardBody>
      </Card>

      {/* Custom CSS - Manual (complex input) */}
      <Card>
        <CardHeader>
          <CardTitle>Custom CSS</CardTitle>
          <CardDescription>
            Add custom CSS styles (advanced users only)
          </CardDescription>
        </CardHeader>
        <CardBody>
          <div className="space-y-2">
            <label htmlFor="customCSS" className="block text-sm font-medium text-gray-700">
              Custom CSS
            </label>
            <textarea
              id="customCSS"
              {...register('visualization.styling.customCSS')}
              rows={8}
              placeholder=".widget-container {
  padding: 16px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}"
              className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="text-sm text-gray-500">
              Use CSS selectors to override default styles. Changes apply only to this widget.
            </p>
          </div>
        </CardBody>
      </Card>

      {/* Styling Tips */}
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-md">
        <div className="flex gap-3">
          <div className="text-yellow-600 flex-shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-yellow-900 mb-1">Styling Caution</h4>
            <ul className="text-sm text-yellow-800 space-y-1 list-disc list-inside">
              <li>Maintain consistent styling across your dashboard</li>
              <li>Custom CSS may override theme changes</li>
              <li>Test your styles in light and dark themes</li>
              <li>Use browser dev tools to inspect widget structure</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
