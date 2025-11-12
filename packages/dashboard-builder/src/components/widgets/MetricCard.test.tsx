import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MetricCard, MetricGrid } from './MetricCard';
import type { MetricData } from '@dashboard/core';

describe('MetricCard', () => {
  it('renders basic metric data', () => {
    const data: MetricData = {
      value: 1234,
      label: 'Total Vulnerabilities',
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('Total Vulnerabilities')).toBeInTheDocument();
    // 1234 is formatted as 1.2K since it's >= 1000
    expect(screen.getByText('1.2K')).toBeInTheDocument();
  });

  it('formats large numbers with K suffix', () => {
    const data: MetricData = {
      value: 5500,
      label: 'Active Assets',
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('5.5K')).toBeInTheDocument();
  });

  it('formats millions with M suffix', () => {
    const data: MetricData = {
      value: 2500000,
      label: 'Events Processed',
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('2.5M')).toBeInTheDocument();
  });

  it('displays unit when provided', () => {
    const data: MetricData = {
      value: 75,
      label: 'Security Score',
      unit: '%',
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getByText('%')).toBeInTheDocument();
  });

  it('displays trend indicator with up direction', () => {
    const data: MetricData = {
      value: 100,
      label: 'Critical Issues',
      trend: {
        direction: 'up',
        percentage: 15.5,
        period: 'last week',
      },
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('↑')).toBeInTheDocument();
    expect(screen.getByText('15.5%')).toBeInTheDocument();
    expect(screen.getByText(/vs last week/)).toBeInTheDocument();
  });

  it('displays trend indicator with down direction', () => {
    const data: MetricData = {
      value: 50,
      label: 'Open Tickets',
      trend: {
        direction: 'down',
        percentage: -20.3,
        period: 'last month',
      },
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('↓')).toBeInTheDocument();
    expect(screen.getByText('20.3%')).toBeInTheDocument();
    expect(screen.getByText(/vs last month/)).toBeInTheDocument();
  });

  it('displays trend indicator with neutral direction', () => {
    const data: MetricData = {
      value: 50,
      label: 'Stable Metric',
      trend: {
        direction: 'neutral',
        percentage: 0,
        period: 'last week',
      },
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('→')).toBeInTheDocument();
    expect(screen.getByText('0.0%')).toBeInTheDocument();
  });

  it('displays comparison value when provided', () => {
    const data: MetricData = {
      value: 100,
      label: 'Current Value',
      comparisonValue: 85,
      unit: 'pts',
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText(/Previous: 85/)).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const data: MetricData = {
      value: 100,
      label: 'Test Metric',
    };

    const { container } = render(<MetricCard data={data} className="custom-class" />);

    expect(container.querySelector('.custom-class')).toBeInTheDocument();
  });

  it('handles string values', () => {
    const data: MetricData = {
      value: 'N/A',
      label: 'Unavailable Metric',
    };

    render(<MetricCard data={data} />);

    expect(screen.getByText('N/A')).toBeInTheDocument();
  });
});

describe('MetricGrid', () => {
  const mockMetrics: MetricData[] = [
    { value: 100, label: 'Metric 1' },
    { value: 200, label: 'Metric 2' },
    { value: 300, label: 'Metric 3' },
  ];

  it('renders all metrics', () => {
    render(<MetricGrid metrics={mockMetrics} />);

    expect(screen.getByText('Metric 1')).toBeInTheDocument();
    expect(screen.getByText('Metric 2')).toBeInTheDocument();
    expect(screen.getByText('Metric 3')).toBeInTheDocument();
  });

  it('applies default 3-column grid', () => {
    const { container } = render(<MetricGrid metrics={mockMetrics} />);

    expect(container.querySelector('.grid-cols-1')).toBeInTheDocument();
    expect(container.querySelector('.lg\\:grid-cols-3')).toBeInTheDocument();
  });

  it('applies 2-column grid when specified', () => {
    const { container } = render(<MetricGrid metrics={mockMetrics} columns={2} />);

    expect(container.querySelector('.md\\:grid-cols-2')).toBeInTheDocument();
  });

  it('applies 4-column grid when specified', () => {
    const { container } = render(<MetricGrid metrics={mockMetrics} columns={4} />);

    expect(container.querySelector('.lg\\:grid-cols-4')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <MetricGrid metrics={mockMetrics} className="custom-grid" />
    );

    expect(container.querySelector('.custom-grid')).toBeInTheDocument();
  });

  it('renders empty grid when no metrics provided', () => {
    const { container } = render(<MetricGrid metrics={[]} />);

    expect(container.querySelector('.grid')).toBeInTheDocument();
    expect(screen.queryByText(/Metric/)).not.toBeInTheDocument();
  });
});
