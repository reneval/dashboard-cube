import React, { useState, useRef, useEffect } from 'react';

/**
 * MultiSelect - Multiple selection dropdown component
 *
 * @example
 * <MultiSelect
 *   value={selectedValues}
 *   onChange={setSelectedValues}
 *   options={[
 *     { value: 'option1', label: 'Option 1' },
 *     { value: 'option2', label: 'Option 2' }
 *   ]}
 *   placeholder="Select options..."
 * />
 */

export interface MultiSelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface MultiSelectProps {
  value: (string | number)[];
  onChange: (value: (string | number)[]) => void;
  options: MultiSelectOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  maxDisplay?: number;
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  value,
  onChange,
  options,
  placeholder = 'Select options...',
  disabled = false,
  className = '',
  maxDisplay = 3,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOptions = options.filter(opt => value.includes(opt.value));

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = (optionValue: string | number) => {
    const newValue = value.includes(optionValue)
      ? value.filter(v => v !== optionValue)
      : [...value, optionValue];
    onChange(newValue);
  };

  const handleRemove = (optionValue: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter(v => v !== optionValue));
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Select Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={`
          w-full px-3 py-2 text-sm text-left border rounded
          bg-background border-border
          flex items-center justify-between gap-2
          hover:border-primary transition-colors
          disabled:opacity-50 disabled:cursor-not-allowed
          ${isOpen ? 'border-primary ring-1 ring-primary' : ''}
        `}
      >
        <div className="flex-1 flex items-center gap-1 flex-wrap min-h-[20px]">
          {selectedOptions.length === 0 ? (
            <span className="text-muted-foreground">{placeholder}</span>
          ) : (
            <>
              {selectedOptions.slice(0, maxDisplay).map((option) => (
                <span
                  key={option.value}
                  className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary rounded text-xs"
                >
                  {option.label}
                  <button
                    type="button"
                    onClick={(e) => handleRemove(option.value, e)}
                    className="hover:text-destructive"
                  >
                    ×
                  </button>
                </span>
              ))}
              {selectedOptions.length > maxDisplay && (
                <span className="px-2 py-0.5 bg-muted text-muted-foreground rounded text-xs">
                  +{selectedOptions.length - maxDisplay} more
                </span>
              )}
            </>
          )}
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          {selectedOptions.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="p-0.5 hover:text-destructive transition-colors"
              title="Clear all"
            >
              ×
            </button>
          )}
          <span className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}>
            ▼
          </span>
        </div>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-[100] w-full mt-1 bg-background border border-border rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {options.map((option) => {
            const isSelected = value.includes(option.value);
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => !option.disabled && handleToggle(option.value)}
                disabled={option.disabled}
                className={`
                  w-full px-3 py-2 text-sm text-left
                  flex items-center gap-2
                  hover:bg-muted transition-colors
                  disabled:opacity-50 disabled:cursor-not-allowed
                  ${isSelected ? 'bg-muted' : ''}
                `}
              >
                <div
                  className={`
                    w-4 h-4 border-2 rounded flex items-center justify-center
                    ${isSelected ? 'border-primary bg-primary' : 'border-border'}
                  `}
                >
                  {isSelected && (
                    <span className="text-white text-xs">✓</span>
                  )}
                </div>
                <span className={isSelected ? 'font-medium text-foreground' : 'text-foreground'}>
                  {option.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
