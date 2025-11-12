import React from 'react';
import type { MetricData } from '@dashboard/core';

interface MetricCardProps {
  data: MetricData;
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({ data, className = '' }) => {
  const { value, label, trend, comparisonValue, unit } = data;

  console.log("Rendering MetricCard:", data);
  return (
    <div
      className={`bg-card border border-border rounded-lg p-6 hover:shadow-md transition-shadow ${className}`}
    >
      {/* Label */}
      <div className="text-sm font-medium text-muted-foreground mb-2">{label}</div>

      {/* Value */}
      <div className="flex items-baseline gap-2">
        <div className="text-3xl font-bold text-foreground">
          {formatValue(value)}
          {unit && <span className="text-lg text-muted-foreground ml-1">{unit}</span>}
        </div>
      </div>

      {/* Trend Indicator */}
      {trend && (
        <div className="flex items-center gap-2 mt-3">
          <TrendIndicator trend={trend} />
          <span className="text-sm text-muted-foreground">
            vs {trend.period}
          </span>
        </div>
      )}

      {/* Comparison Value */}
      {comparisonValue !== undefined && (
        <div className="text-sm text-muted-foreground mt-2">
          Previous: {formatValue(comparisonValue)}
          {unit && <span className="ml-1">{unit}</span>}
        </div>
      )}
    </div>
  );
};

interface TrendIndicatorProps {
  trend: MetricData['trend'];
}

const TrendIndicator: React.FC<TrendIndicatorProps> = ({ trend }) => {
  if (!trend) return null;

  const { direction, percentage } = trend;

  const colorClass =
    direction === 'up'
      ? 'text-green-600'
      : direction === 'down'
      ? 'text-red-600'
      : 'text-gray-600';

  const icon =
    direction === 'up' ? '↑' : direction === 'down' ? '↓' : '→';

  return (
    <div className={`flex items-center gap-1 ${colorClass} font-medium`}>
      <span className="text-lg">{icon}</span>
      <span>{Math.abs(percentage).toFixed(1)}%</span>
    </div>
  );
};

function formatValue(value: number | string): string {
  if (typeof value === 'number') {
    // Format large numbers with commas
    if (Math.abs(value) >= 1000000) {
      return (value / 1000000).toFixed(1) + 'M';
    }
    if (Math.abs(value) >= 1000) {
      return (value / 1000).toFixed(1) + 'K';
    }
    return value.toLocaleString();
  }
  return String(value);
}

// Metric Grid for displaying multiple metrics
interface MetricGridProps {
  metrics: MetricData[];
  columns?: 2 | 3 | 4;
  className?: string;
}

export const MetricGrid: React.FC<MetricGridProps> = ({
  metrics,
  columns = 3,
  className = '',
}) => {
  const gridCols = {
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
  };

  return (
    <div className={`grid ${gridCols[columns]} gap-4 ${className}`}>
      {metrics.map((metric, index) => (
        <MetricCard key={index} data={metric} />
      ))}
    </div>
  );
};
