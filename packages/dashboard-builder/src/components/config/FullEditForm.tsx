import React, { useState } from 'react';
import { Accordion } from './shared/Accordion';
import { BasicConfigSection } from './sections/BasicConfigSection';
import { DataSourceConfigSection } from './sections/DataSourceConfigSection';
import { VisualizationConfigSection } from './sections/VisualizationConfigSection';
import { FiltersConfigSection } from './sections/FiltersConfigSection';
import { InteractionsConfigSection } from './sections/InteractionsConfigSection';
import { StylingConfigSection } from './sections/StylingConfigSection';
import { AdvancedConfigSection } from './sections/AdvancedConfigSection';
import { useValidation } from './useValidation';
import { useFormContext } from 'react-hook-form';
import type { Widget } from '@dashboard/core';

/**
 * FullEditForm - Complete configuration interface with accordion sections
 *
 * Provides access to all widget configuration options organized into
 * collapsible accordion sections for better progressive disclosure.
 *
 * Sections:
 * - Basic: Title, type, refresh settings
 * - Data: Data source, query, parameters
 * - Visualization: Chart type, styling, display options
 * - Filters: Widget-level data filters
 * - Interactions: Click/hover behaviors, drill-down
 * - Styling: Colors, typography, custom CSS
 * - Advanced: ABAC security, permissions, performance
 */

interface Section {
  id: string;
  title: string;
  icon: string;
  description: string;
  component: React.FC;
  defaultOpen?: boolean;
}

const SECTIONS: Section[] = [
  {
    id: 'basic',
    title: 'Basic Settings',
    icon: '⚙️',
    description: 'Widget title, type, and refresh settings',
    component: BasicConfigSection,
    defaultOpen: true, // Open by default for immediate access
  },
  {
    id: 'data',
    title: 'Data Source',
    icon: '🗄️',
    description: 'Configure data cube, query, and parameters',
    component: DataSourceConfigSection,
    defaultOpen: true, // Open by default as it's essential
  },
  {
    id: 'visualization',
    title: 'Visualization',
    icon: '📊',
    description: 'Chart type, data mapping, and display options',
    component: VisualizationConfigSection,
    defaultOpen: false,
  },
  {
    id: 'filters',
    title: 'Filters',
    icon: '🔍',
    description: 'Add filters to refine widget data',
    component: FiltersConfigSection,
    defaultOpen: false,
  },
  {
    id: 'interactions',
    title: 'Interactions',
    icon: '🔗',
    description: 'Click and hover behaviors, cross-widget filtering',
    component: InteractionsConfigSection,
    defaultOpen: false,
  },
  {
    id: 'styling',
    title: 'Styling',
    icon: '🎨',
    description: 'Colors, fonts, and custom CSS',
    component: StylingConfigSection,
    defaultOpen: false,
  },
  {
    id: 'advanced',
    title: 'Advanced',
    icon: '⚡',
    description: 'Security, permissions, and performance tuning',
    component: AdvancedConfigSection,
    defaultOpen: false,
  },
];

export const FullEditForm: React.FC = () => {
  const { watch } = useFormContext();
  const formValues = watch();
  const { getSectionErrors } = useValidation(formValues as Partial<Widget>);

  // Track which sections are expanded
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(SECTIONS.filter((s) => s.defaultOpen).map((s) => s.id))
  );

  const toggleSection = (sectionId: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return next;
    });
  };

  return (
    <div className="space-y-3">
      {/* Quick mode CTA */}
      <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-blue-700">
              <strong>Pro tip:</strong> For quick edits, try{' '}
              <button
                type="button"
                className="font-semibold underline hover:no-underline"
                onClick={() => {
                  const event = new CustomEvent('switchToQuickEdit');
                  window.dispatchEvent(event);
                }}
              >
                Quick Edit mode
              </button>
            </span>
          </div>
          <button
            type="button"
            className="text-xs text-blue-600 hover:text-blue-700"
            onClick={() => {
              // Expand all sections
              setExpandedSections(new Set(SECTIONS.map((s) => s.id)));
            }}
          >
            Expand All
          </button>
        </div>
      </div>

      {/* Accordion sections */}
      <div className="space-y-2">
        {SECTIONS.map((section) => {
          const SectionComponent = section.component;
          const errorCount = getSectionErrors(section.id);
          const isExpanded = expandedSections.has(section.id);

          return (
            <Accordion
              key={section.id}
              title={
                <div className="flex items-center gap-3 flex-1">
                  <span className="text-lg" aria-hidden>
                    {section.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-foreground">
                        {section.title}
                      </span>
                      {errorCount > 0 && (
                        <span
                          className="text-xs px-1.5 py-0.5 rounded bg-red-100 text-red-700"
                          aria-label={`${errorCount} errors`}
                        >
                          {errorCount} {errorCount === 1 ? 'error' : 'errors'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {section.description}
                    </p>
                  </div>
                </div>
              }
              isOpen={isExpanded}
              onToggle={() => toggleSection(section.id)}
              variant={errorCount > 0 ? 'error' : 'default'}
            >
              <div className="p-6 bg-background">
                <SectionComponent />
              </div>
            </Accordion>
          );
        })}
      </div>

      {/* Collapse all button at bottom */}
      <div className="flex justify-center pt-2">
        <button
          type="button"
          className="text-sm text-muted-foreground hover:text-foreground"
          onClick={() => {
            // Collapse all sections
            setExpandedSections(new Set());
          }}
        >
          Collapse All Sections
        </button>
      </div>
    </div>
  );
};
