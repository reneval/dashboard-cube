import React, { useState, useEffect } from 'react';
import type { Widget } from '@dashboard/core';
import { useWidgetTemplateStore } from '../../stores/widgetTemplateStore';
import type { TemplateCategory, TemplateScope } from '../../types/widgetTemplate';

interface SaveTemplateModalProps {
  widget: Widget | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const SaveTemplateModal: React.FC<SaveTemplateModalProps> = ({
  widget,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { createTemplate, isLoading } = useWidgetTemplateStore();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'chart' as TemplateCategory,
    tags: '',
    scope: 'user' as TemplateScope,
  });

  const [error, setError] = useState<string | null>(null);

  // Initialize form with widget data when modal opens
  useEffect(() => {
    if (widget && isOpen) {
      setFormData({
        name: `${widget.title} Template`,
        description: '',
        category: widget.type as TemplateCategory,
        tags: '',
        scope: 'user',
      });
      setError(null);
    }
  }, [widget, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!widget) {
      setError('No widget provided');
      return;
    }

    setError(null);

    try {
      // Extract template configuration from widget
      // Exclude instance-specific data (id, actual data source connection)
      const config = {
        type: widget.type,
        title: formData.name,
        refreshInterval: widget.refreshInterval,
        visualization: widget.visualization,
        query: {
          baseQuery: widget.query.baseQuery,
          cube: widget.query.cube,
          requiredAttributes: widget.query.requiredAttributes,
          organizationField: widget.query.organizationField,
          teamFields: widget.query.teamFields,
          parameters: widget.query.parameters,
        },
        filters: widget.filters,
        interactions: widget.interactions,
        dataSourceType: widget.dataSource.type,
      };

      // Get icon based on widget type
      const icon = getIconForType(widget.type);

      // Create template
      await createTemplate({
        name: formData.name,
        description: formData.description,
        category: formData.category,
        icon,
        tags: formData.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        scope: formData.scope,
        config,
      });

      // Success!
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save template';
      setError(errorMessage);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Modal Overlay */}
      <div
        className="fixed inset-0 bg-black/50 z-[9998]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Content */}
      <div
        className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-template-title"
      >
        <div
          className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h2 id="save-template-title" className="text-xl font-semibold text-gray-900">
              Save as Template
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Template Name */}
            <div>
              <label htmlFor="template-name" className="block text-sm font-medium text-gray-700 mb-1">
                Template Name <span className="text-red-500">*</span>
              </label>
              <input
                id="template-name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Monthly Sales Chart"
                required
              />
            </div>

            {/* Description */}
            <div>
              <label htmlFor="template-desc" className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                id="template-desc"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                rows={3}
                placeholder="Describe what this template is for..."
              />
            </div>

            {/* Category */}
            <div>
              <label htmlFor="template-category" className="block text-sm font-medium text-gray-700 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <select
                id="template-category"
                value={formData.category}
                onChange={(e) =>
                  setFormData({ ...formData, category: e.target.value as TemplateCategory })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="chart">Chart</option>
                <option value="table">Table</option>
                <option value="metric">Metric</option>
                <option value="filter">Filter</option>
                <option value="custom">Custom</option>
              </select>
            </div>

            {/* Tags */}
            <div>
              <label htmlFor="template-tags" className="block text-sm font-medium text-gray-700 mb-1">
                Tags
              </label>
              <input
                id="template-tags"
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="sales, revenue, monthly (comma-separated)"
              />
              <p className="mt-1 text-xs text-gray-500">Separate multiple tags with commas</p>
            </div>

            {/* Visibility */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Visibility <span className="text-red-500">*</span>
              </label>
              <div className="space-y-2">
                <label className="flex items-start">
                  <input
                    type="radio"
                    name="scope"
                    value="user"
                    checked={formData.scope === 'user'}
                    onChange={(e) =>
                      setFormData({ ...formData, scope: e.target.value as TemplateScope })
                    }
                    className="mt-0.5 mr-2"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Private</div>
                    <div className="text-xs text-gray-500">Only you can see and use this template</div>
                  </div>
                </label>
                <label className="flex items-start">
                  <input
                    type="radio"
                    name="scope"
                    value="organization"
                    checked={formData.scope === 'organization'}
                    onChange={(e) =>
                      setFormData({ ...formData, scope: e.target.value as TemplateScope })
                    }
                    className="mt-0.5 mr-2"
                  />
                  <div>
                    <div className="text-sm font-medium text-gray-900">Organization-wide</div>
                    <div className="text-xs text-gray-500">
                      Share with your entire organization
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <p className="text-sm text-red-800">{error}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 transition-colors"
                disabled={isLoading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                disabled={isLoading}
              >
                {isLoading ? 'Saving...' : 'Save Template'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

/**
 * Get icon emoji for widget type
 */
function getIconForType(type: string): string {
  const icons: Record<string, string> = {
    chart: '📈',
    table: '📋',
    metric: '🎯',
    filter: '🔍',
  };
  return icons[type] || '📊';
}
