import React from 'react';

/**
 * NumberInput - Number input with increment/decrement buttons
 *
 * @example
 * <NumberInput
 *   value={refreshInterval}
 *   onChange={setRefreshInterval}
 *   min={0}
 *   max={3600}
 *   step={30}
 *   suffix="seconds"
 * />
 */

export interface NumberInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  placeholder?: string;
  suffix?: string;
  prefix?: string;
  className?: string;
}

export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onChange,
  min,
  max,
  step = 1,
  disabled = false,
  placeholder,
  suffix,
  prefix,
  className = '',
}) => {
  const handleIncrement = () => {
    const newValue = value + step;
    if (max === undefined || newValue <= max) {
      onChange(newValue);
    }
  };

  const handleDecrement = () => {
    const newValue = value - step;
    if (min === undefined || newValue >= min) {
      onChange(newValue);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = parseFloat(e.target.value);
    if (!isNaN(newValue)) {
      if ((min === undefined || newValue >= min) && (max === undefined || newValue <= max)) {
        onChange(newValue);
      }
    }
  };

  const canDecrement = min === undefined || value > min;
  const canIncrement = max === undefined || value < max;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {prefix && (
        <span className="text-sm text-muted-foreground">{prefix}</span>
      )}

      <div className="flex items-center border border-border rounded bg-background overflow-hidden">
        <button
          type="button"
          onClick={handleDecrement}
          disabled={disabled || !canDecrement}
          className="px-3 py-2 text-sm hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed border-r border-border"
        >
          −
        </button>

        <input
          type="number"
          value={value}
          onChange={handleInputChange}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          placeholder={placeholder}
          className="w-20 px-3 py-2 text-sm text-center bg-background text-foreground focus:outline-none disabled:opacity-50"
        />

        <button
          type="button"
          onClick={handleIncrement}
          disabled={disabled || !canIncrement}
          className="px-3 py-2 text-sm hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed border-l border-border"
        >
          +
        </button>
      </div>

      {suffix && (
        <span className="text-sm text-muted-foreground">{suffix}</span>
      )}
    </div>
  );
};
