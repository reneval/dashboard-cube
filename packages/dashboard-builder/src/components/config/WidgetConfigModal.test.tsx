import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { WidgetConfigModal } from './WidgetConfigModal';

// Minimal widget object sufficient to render the modal
const makeWidget = () => ({
  id: 'w1',
  type: 'table',
  title: 'Test Widget',
  dataSource: {
    id: 'default',
    name: 'Default DS',
    type: 'clickhouse',
    connection: {},
  },
  query: {
    baseQuery: 'SELECT 1',
    organizationField: 'organization_id',
    requiredAttributes: [],
    parameters: [],
  },
  visualization: {
    type: 'table',
    mapping: {},
    styling: {},
    options: {},
  },
  filters: [],
  interactions: [],
  refreshInterval: 0,
} as any);

describe('WidgetConfigModal UX', () => {
  beforeEach(() => {
    localStorage.removeItem('widgetConfigPreviewCollapsed');
  });

  it('renders, navigates sections, and toggles preview', async () => {
    const user = userEvent.setup();
    const widget = makeWidget();
    const onSave = vi.fn();
    const onClose = vi.fn();

    render(
      <WidgetConfigModal widget={widget} isOpen={true} onClose={onClose} onSave={onSave} />
    );

    // Header renders
    expect(screen.getByRole('heading', { name: /configure widget/i })).toBeInTheDocument();

    // Default active section is Basic (tab visible)
    const basicTab = screen.getByRole('tab', { name: /basic/i });
    expect(basicTab).toHaveAttribute('aria-selected', 'true');

    // Navigate to Data Source section
    const dataTab = screen.getByRole('tab', { name: /data source/i });
    await user.click(dataTab);
    // Verify section content appears, which implies tab switch
    expect(await screen.findByText(/data source & query/i)).toBeInTheDocument();
    // Re-query tab after re-render to check selection
    expect(screen.getByRole('tab', { name: /data source/i })).toHaveAttribute('aria-selected', 'true');
    // Ensure label text is present (custom select may not expose a native control)
    expect(screen.getByText(/select cube/i)).toBeInTheDocument();

    // Preview is visible
    expect(screen.getByText(/live preview/i)).toBeInTheDocument();

    // Collapse preview via header toggle button
    await user.click(screen.getByRole('button', { name: /hide preview panel/i }));
    expect(screen.getByRole('button', { name: /show preview panel/i })).toBeInTheDocument();

    // Expand preview again
    await user.click(screen.getByRole('button', { name: /show preview panel/i }));
    expect(screen.getByText(/live preview/i)).toBeInTheDocument();

    // Navigate to Filters and back to Basic to ensure no freeze
    const filtersTab = screen.getByRole('tab', { name: /filters/i });
    await user.click(filtersTab);
    expect(await screen.findByText(/widget filters/i)).toBeInTheDocument();
    const basicTabAgain = screen.getByRole('tab', { name: /basic/i });
    await user.click(basicTabAgain);
    expect(await screen.findByText(/basic settings/i)).toBeInTheDocument();

    // Navigate to Advanced and back to Visualization
    const advancedTab = screen.getByRole('tab', { name: /advanced/i });
    await user.click(advancedTab);
    expect(await screen.findByText(/advanced configuration/i)).toBeInTheDocument();
    const vizTab = screen.getByRole('tab', { name: /visualization/i });
    await user.click(vizTab);
    expect(await screen.findByText(/visualization settings/i)).toBeInTheDocument();
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    const widget = makeWidget();
    const onClose = vi.fn();

    render(
      <WidgetConfigModal widget={widget} isOpen={true} onClose={onClose} onSave={vi.fn()} />
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
