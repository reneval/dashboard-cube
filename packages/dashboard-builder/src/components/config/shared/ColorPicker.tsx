import React, { useState, useRef, useEffect } from 'react';
import { cn } from '../../../utils/cn';

/**
 * ColorPicker - Enhanced color selection component
 *
 * Features:
 * - Preset color palette with hover effects
 * - Custom color input with native picker
 * - Copy to clipboard functionality
 * - Smooth animations and transitions
 * - Keyboard accessible
 *
 * @example
 * <ColorPicker
 *   value={color}
 *   onChange={setColor}
 *   presets={['#dc2626', '#f97316', '#fbbf24', '#22c55e']}
 * />
 */

export interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  presets?: string[];
  disabled?: boolean;
  className?: string;
}

const DEFAULT_PRESETS = [
  { color: '#dc2626', name: 'Red' },
  { color: '#f97316', name: 'Orange' },
  { color: '#fbbf24', name: 'Yellow' },
  { color: '#22c55e', name: 'Green' },
  { color: '#3b82f6', name: 'Blue' },
  { color: '#8b5cf6', name: 'Purple' },
  { color: '#ec4899', name: 'Pink' },
  { color: '#6b7280', name: 'Gray' },
  { color: '#000000', name: 'Black' },
  { color: '#ffffff', name: 'White' },
];

export const ColorPicker: React.FC<ColorPickerProps> = ({
  value,
  onChange,
  presets: customPresets,
  disabled = false,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [customColor, setCustomColor] = useState(value);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Convert custom presets to preset objects
  const presets = customPresets
    ? customPresets.map((c) => ({
        color: typeof c === 'string' ? c : c.color,
        name: typeof c === 'string' ? c : c.name,
      }))
    : DEFAULT_PRESETS;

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

  // Reset copied state after 2 seconds
  useEffect(() => {
    if (copied) {
      const timeout = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timeout);
    }
  }, [copied]);

  const handleColorSelect = (color: string) => {
    onChange(color);
    setCustomColor(color);
    setIsOpen(false);
  };

  const handleCustomColorChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const color = e.target.value;
    setCustomColor(color);
    onChange(color);
  };

  const handleCopyColor = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch (err) {
      console.error('Failed to copy color:', err);
    }
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Color Button */}
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={cn(
          'flex items-center gap-2 px-3 py-2 text-sm border rounded-lg',
          'bg-background border-border',
          'hover:border-primary hover:shadow-sm transition-all duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:opacity-50 disabled:cursor-not-allowed'
        )}
      >
        <div
          className="w-6 h-6 rounded border-2 border-border shadow-sm"
          style={{ backgroundColor: value }}
        />
        <span className="text-foreground font-mono text-xs">{value}</span>
        <svg
          className={cn('ml-auto w-3 h-3 transition-transform duration-200', isOpen && 'rotate-180')}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Color Picker Dropdown */}
      {isOpen && (
        <div className="absolute z-50 mt-2 p-4 bg-background border border-border rounded-lg shadow-xl w-64 animate-in fade-in slide-in-from-top-2 duration-200">
          {/* Preset Colors */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-foreground mb-2">
              Preset Colors
            </label>
            <div className="grid grid-cols-5 gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.color}
                  type="button"
                  onClick={() => handleColorSelect(preset.color)}
                  className={cn(
                    'w-10 h-10 rounded-lg border-2 transition-all duration-150',
                    'hover:scale-110 hover:shadow-md',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    preset.color === value
                      ? 'border-primary ring-2 ring-primary ring-offset-2 scale-105'
                      : 'border-border'
                  )}
                  style={{ backgroundColor: preset.color }}
                  title={`${preset.name} (${preset.color})`}
                  aria-label={`Select ${preset.name} color`}
                />
              ))}
            </div>
          </div>

          {/* Custom Color Input */}
          <div className="pt-3 border-t border-border space-y-2">
            <label className="block text-xs font-medium text-foreground">
              Custom Color
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={customColor}
                onChange={handleCustomColorChange}
                className="w-12 h-10 rounded-lg border-2 border-border cursor-pointer bg-transparent"
                title="Pick a custom color"
              />
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={customColor}
                  onChange={handleCustomColorChange}
                  placeholder="#000000"
                  className={cn(
                    'w-full px-3 py-2 text-xs font-mono border border-border rounded-lg',
                    'bg-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    'transition-all duration-150'
                  )}
                />
              </div>
              <button
                type="button"
                onClick={handleCopyColor}
                className={cn(
                  'px-3 py-2 text-xs font-medium rounded-lg transition-all duration-150',
                  copied
                    ? 'bg-green-500/10 text-green-700 dark:text-green-400 border border-green-500/20'
                    : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                )}
                title="Copy color to clipboard"
              >
                {copied ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
