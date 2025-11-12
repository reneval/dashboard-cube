import React from 'react';
import { useFormContext } from 'react-hook-form';
import { FormInput } from '../form';
import { Card, CardHeader, CardTitle, CardDescription, CardBody } from '../shared';

/**
 * AdvancedConfigSection - Refactored with react-hook-form
 *
 * Handles advanced configuration: ABAC security, performance settings
 */

export const AdvancedConfigSection: React.FC = () => {
  const { watch } = useFormContext();

  const widgetId = watch('id');
  const widgetType = watch('type');

  return (
    <div className="advanced-config-section space-y-6">
      {/* Section Header */}
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-1">Advanced Configuration</h3>
        <p className="text-sm text-muted-foreground">
          Security, performance, and technical settings
        </p>
      </div>

      {/* ABAC Security */}
      <Card>
        <CardHeader>
          <CardTitle>Security (ABAC)</CardTitle>
          <CardDescription>
            Attribute-Based Access Control configuration for multi-tenant security
          </CardDescription>
        </CardHeader>
        <CardBody className="space-y-6">
          {/* Warning Banner */}
          <div className="p-4 bg-red-50 border border-red-200 rounded-md">
            <div className="flex gap-3">
              <div className="text-red-600 flex-shrink-0">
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
                <h4 className="text-sm font-semibold text-red-900 mb-1">Security Warning</h4>
                <p className="text-sm text-red-800">
                  Incorrect security configuration can expose sensitive data. Ensure you understand
                  ABAC concepts before modifying these settings.
                </p>
              </div>
            </div>
          </div>

          <FormInput
            name="query.organizationField"
            label="Organization Field"
            required
            placeholder="e.g., organization_id, org_id"
            helpText="Database field used to filter data by organization"
          />

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Required Attributes
            </label>
            <p className="text-sm text-gray-500 mb-2">
              User must have these attributes to view this widget (comma-separated)
            </p>
            <input
              type="text"
              {...useFormContext().register('query.requiredAttributes')}
              placeholder="e.g., viewSecurity, viewVulnerabilities"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Team Fields (Optional)
            </label>
            <p className="text-sm text-gray-500 mb-2">
              Additional fields to filter by team or department (comma-separated)
            </p>
            <input
              type="text"
              {...useFormContext().register('query.teamFields')}
              placeholder="e.g., team_id, department_id"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </CardBody>
      </Card>

      {/* Performance Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Performance</CardTitle>
          <CardDescription>
            Query optimization and caching configuration
          </CardDescription>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="p-3 bg-gray-100 border border-gray-300 rounded-md">
            <p className="text-sm text-gray-600">
              Performance settings are managed at the data source level. Individual widget
              optimization will be available in a future release.
            </p>
          </div>

          {/* Placeholder for future features */}
          <div className="space-y-2 opacity-50">
            <label className="block text-sm font-medium text-gray-700">
              Query Timeout (seconds)
            </label>
            <input
              type="number"
              disabled
              value={30}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 cursor-not-allowed"
            />
            <p className="text-sm text-gray-500">Coming soon</p>
          </div>

          <div className="space-y-2 opacity-50">
            <label className="block text-sm font-medium text-gray-700">
              Cache Duration (seconds)
            </label>
            <input
              type="number"
              disabled
              value={300}
              className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 cursor-not-allowed"
            />
            <p className="text-sm text-gray-500">Coming soon</p>
          </div>
        </CardBody>
      </Card>

      {/* Widget Metadata */}
      <Card>
        <CardHeader>
          <CardTitle>Widget Metadata</CardTitle>
          <CardDescription>Technical information about this widget</CardDescription>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Widget ID</label>
              <code className="block px-3 py-2 bg-gray-100 border border-gray-300 rounded text-sm font-mono text-gray-700">
                {widgetId}
              </code>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Widget Type</label>
              <code className="block px-3 py-2 bg-gray-100 border border-gray-300 rounded text-sm font-mono text-gray-700 capitalize">
                {widgetType}
              </code>
            </div>
          </div>

          <div className="p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
            <strong>Note:</strong> Widget ID is used for interactions and references. Do not change
            it unless you update all references.
          </div>
        </CardBody>
      </Card>

      {/* Advanced Tips */}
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
            <h4 className="text-sm font-semibold text-gray-900 mb-1">Advanced Configuration Tips</h4>
            <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
              <li>
                <strong>Organization Field:</strong> Critical for multi-tenant security. Must match
                your database schema.
              </li>
              <li>
                <strong>Required Attributes:</strong> Users without these attributes won't see this
                widget.
              </li>
              <li>
                <strong>Team Fields:</strong> Optional additional filtering for team-based access.
              </li>
              <li>Test security settings thoroughly before deploying to production</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
