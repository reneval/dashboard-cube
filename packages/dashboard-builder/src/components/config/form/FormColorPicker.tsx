import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useFormContext } from 'react-hook-form';
import { HexColorPicker } from 'react-colorful';

export interface FormColorPickerProps {
  name: string;
  label?: string;
  presets?: string[];
  disabled?: boolean;
  required?: boolean;
  helpText?: string;
  className?: string;
  onChange?: (color: string) => void;
}

const DEFAULT_PRESETS = [
  '#dc2626', // red-600
  '#ea580c', // orange-600
  '#ca8a04', // yellow-600
  '#16a34a', // green-600
  '#0891b2', // cyan-600
  '#2563eb', // blue-600
  '#7c3aed', // violet-600
  '#c026d3', // fuchsia-600
  '#64748b', // slate-500
  '#000000', // black
];

export const FormColorPicker: React.FC<FormColorPickerProps> = ({
  name,
  label,
  presets = DEFAULT_PRESETS,
  disabled = false,
  required = false,
  helpText,
  className = '',
  onChange,
}) => {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext();

  const [isOpen, setIsOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const dropdownContentRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const currentValue = watch(name) || '#000000';
  const error = errors[name]?.message as string | undefined;

  // Calculate dropdown position using fixed positioning (for portal)
  const updateDropdownPosition = () => {
    if (buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const dropdownHeight = 300; // Estimated picker height with presets
      const viewportHeight = window.innerHeight;
      const spaceBelow = viewportHeight - buttonRect.bottom;
      const spaceAbove = buttonRect.top;

      let top: number;

      // If not enough space below but enough space above, open upward
      if (spaceBelow < dropdownHeight && spaceAbove > spaceBelow) {
        top = buttonRect.top - Math.min(dropdownHeight, spaceAbove);
      } else {
        top = buttonRect.bottom;
      }

      setDropdownStyle({
        position: 'fixed',
        left: buttonRect.left,
        top: top,
        width: buttonRect.width,
        maxHeight: `${Math.min(dropdownHeight, Math.max(spaceBelow, spaceAbove) - 8)}px`,
        zIndex: 9999,
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      updateDropdownPosition();

      // Update position on scroll and resize
      const handleScroll = () => {
        updateDropdownPosition();
      };

      const handleResize = () => {
        updateDropdownPosition();
      };

      window.addEventListener('scroll', handleScroll, true);
      window.addEventListener('resize', handleResize);

      return () => {
        window.removeEventListener('scroll', handleScroll, true);
        window.removeEventListener('resize', handleResize);
      };
    }
  }, [isOpen]);

  // Close picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      // Check if click is outside both the dropdown content AND the button
      if (
        dropdownContentRef.current &&
        !dropdownContentRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleColorChange = (color: string) => {
    setValue(name, color, { shouldValidate: true, shouldDirty: true });
    if (onChange) {
      onChange(color);
    }
  };

  return (
    <div className={`form-field ${className}`}>
      {label && (
        <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        {/* Hidden input for form registration */}
        <input
          type="hidden"
          {...register(name, {
            required: required ? `${label || name} is required` : false,
            pattern: {
              value: /^#[0-9A-F]{6}$/i,
              message: 'Invalid color format (use #RRGGBB)',
            },
          })}
        />

        {/* Color trigger button */}
        <button
          ref={buttonRef}
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={`
            w-full px-3 py-2 text-left border rounded-md flex items-center gap-3
            ${error ? 'border-red-500' : 'border-gray-300'}
            ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white hover:border-gray-400'}
            focus:outline-none focus:ring-2
            ${error ? 'focus:ring-red-500' : 'focus:ring-blue-500'}
            transition-colors
          `}
        >
          <div
            className="w-8 h-8 rounded border border-gray-300"
            style={{ backgroundColor: currentValue }}
          />
          <span className="text-gray-900 font-mono text-sm">{currentValue.toUpperCase()}</span>
        </button>

        {/* Color picker dropdown (rendered via portal) */}
        {isOpen &&
          createPortal(
            <div ref={dropdownContentRef} style={dropdownStyle} className="p-4 bg-white border border-gray-300 rounded-md shadow-lg overflow-auto">
            <HexColorPicker color={currentValue} onChange={handleColorChange} />

            {presets && presets.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-200">
                <p className="text-xs font-medium text-gray-700 mb-2">Presets</p>
                <div className="grid grid-cols-5 gap-2">
                  {presets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleColorChange(preset)}
                      className={`
                        w-8 h-8 rounded border-2 transition-all
                        ${currentValue === preset ? 'border-blue-500 scale-110' : 'border-gray-300 hover:scale-105'}
                      `}
                      style={{ backgroundColor: preset }}
                      title={preset}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Text input for manual entry */}
            <div className="mt-3">
              <input
                type="text"
                value={currentValue}
                onChange={(e) => {
                  const value = e.target.value;
                  if (/^#[0-9A-F]{0,6}$/i.test(value)) {
                    handleColorChange(value);
                  }
                }}
                placeholder="#000000"
                className="w-full px-3 py-2 border border-gray-300 rounded-md font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>,
          document.body
        )}
      </div>

      {helpText && !error && (
        <p className="mt-1 text-sm text-gray-500">{helpText}</p>
      )}

      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
