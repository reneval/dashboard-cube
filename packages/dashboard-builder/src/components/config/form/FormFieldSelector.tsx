import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useFormContext } from 'react-hook-form';

export interface FieldOption {
  name: string;
  type: 'dimension' | 'measure';
  title?: string;
  description?: string;
}

export interface FormFieldSelectorProps {
  name: string;
  label?: string;
  fields: FieldOption[];
  mode?: 'simple' | 'advanced';
  multiple?: boolean;
  disabled?: boolean;
  required?: boolean;
  helpText?: string;
  filter?: 'dimension' | 'measure' | 'all';
  placeholder?: string;
  className?: string;
  onChange?: (selected: string | string[]) => void;
}

export const FormFieldSelector: React.FC<FormFieldSelectorProps> = ({
  name,
  label,
  fields,
  mode = 'simple',
  multiple = false,
  disabled = false,
  required = false,
  helpText,
  filter = 'all',
  placeholder = 'Select fields...',
  className = '',
  onChange,
}) => {
  const {
    register,
    setValue,
    watch,
    formState: { errors },
  } = useFormContext();

  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(mode === 'advanced');
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  const dropdownContentRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const currentValue = watch(name);
  const selectedValues = Array.isArray(currentValue)
    ? currentValue
    : currentValue
    ? [currentValue]
    : [];

  const error = errors[name]?.message as string | undefined;

  // Calculate dropdown position using fixed positioning (for portal)
  const updateDropdownPosition = () => {
    if (buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const dropdownHeight = 320; // max-h-80 = 320px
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

  // Click-outside handler to close dropdown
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
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isOpen]);

  // Filter fields by type and search term
  const filteredFields = fields.filter((field) => {
    const matchesFilter = filter === 'all' || field.type === filter;
    const matchesSearch =
      !searchTerm ||
      field.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      field.title?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const dimensions = filteredFields.filter((f) => f.type === 'dimension');
  const measures = filteredFields.filter((f) => f.type === 'measure');

  const handleToggleField = (fieldName: string) => {
    if (disabled) return;

    let newValue: string | string[];

    if (multiple) {
      // Multi-select mode
      if (selectedValues.includes(fieldName)) {
        newValue = selectedValues.filter((v) => v !== fieldName);
      } else {
        newValue = [...selectedValues, fieldName];
      }
    } else {
      // Single select mode
      newValue = fieldName;
      setIsOpen(false);
    }

    setValue(name, newValue, { shouldValidate: true, shouldDirty: true });
    if (onChange) {
      onChange(newValue);
    }
  };

  const handleRemoveField = (fieldName: string) => {
    if (disabled) return;

    const newValue = multiple
      ? selectedValues.filter((v) => v !== fieldName)
      : '';

    setValue(name, newValue, { shouldValidate: true, shouldDirty: true });
    if (onChange) {
      onChange(newValue);
    }
  };

  // Simple mode: Multi-select dropdown
  if (!showAdvanced) {
    return (
      <div className={`form-field relative ${className}`}>
        {label && (
          <div className="flex items-center justify-between mb-1">
            <label htmlFor={name} className="block text-sm font-medium text-gray-700">
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </label>
            {mode !== 'advanced' && (
              <button
                type="button"
                onClick={() => setShowAdvanced(true)}
                className="text-xs text-blue-600 hover:text-blue-700"
              >
                Advanced
              </button>
            )}
          </div>
        )}

        <input
          type="hidden"
          {...register(name, {
            required: required ? `${label || name} is required` : false,
          })}
        />

        {/* Selected fields display */}
        {selectedValues.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {selectedValues.map((fieldName) => {
              const field = fields.find((f) => f.name === fieldName);
              return (
                <span
                  key={fieldName}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-sm"
                >
                  <span className="text-xs">
                    {field?.type === 'dimension' ? '📊' : '📈'}
                  </span>
                  {field?.title || fieldName}
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemoveField(fieldName)}
                      className="ml-1 text-blue-600 hover:text-blue-800"
                    >
                      ×
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        )}

        {/* Dropdown trigger */}
        <button
          ref={buttonRef}
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={`
            w-full px-3 py-2 text-left border rounded-md flex items-center justify-between
            ${error ? 'border-red-500' : 'border-gray-300'}
            ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white hover:border-gray-400'}
            focus:outline-none focus:ring-2
            ${error ? 'focus:ring-red-500' : 'focus:ring-blue-500'}
            transition-colors
          `}
        >
          <span className="text-gray-500 text-sm">
            {selectedValues.length === 0
              ? placeholder
              : `${selectedValues.length} field${selectedValues.length > 1 ? 's' : ''} selected`}
          </span>
          <svg
            className={`w-5 h-5 text-gray-400 transition-transform ${isOpen ? 'transform rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Dropdown content (rendered via portal) */}
        {isOpen &&
          createPortal(
            <div ref={dropdownContentRef} style={dropdownStyle} className="bg-white border border-gray-300 rounded-md shadow-lg overflow-auto">
            {/* Search */}
            <div className="p-2 border-b border-gray-200 sticky top-0 bg-white">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search fields..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            {/* Field list */}
            <div className="py-2">
              {dimensions.length > 0 && (
                <div className="mb-2">
                  <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase">
                    Dimensions
                  </div>
                  {dimensions.map((field) => (
                    <label
                      key={field.name}
                      className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedValues.includes(field.name)}
                        onChange={() => handleToggleField(field.name)}
                        className="mr-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">
                          {field.title || field.name}
                        </div>
                        {field.description && (
                          <div className="text-xs text-gray-500">{field.description}</div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {measures.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase">
                    Measures
                  </div>
                  {measures.map((field) => (
                    <label
                      key={field.name}
                      className="flex items-center px-3 py-2 hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedValues.includes(field.name)}
                        onChange={() => handleToggleField(field.name)}
                        className="mr-3 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">
                          {field.title || field.name}
                        </div>
                        {field.description && (
                          <div className="text-xs text-gray-500">{field.description}</div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              )}

              {filteredFields.length === 0 && (
                <div className="px-3 py-4 text-sm text-gray-500 text-center">
                  No fields found
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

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
  }

  // Advanced mode: Drag-and-drop (simplified version - can be enhanced)
  return (
    <div className={`form-field ${className}`}>
      {label && (
        <div className="flex items-center justify-between mb-1">
          <label className="block text-sm font-medium text-gray-700">
            {label}
            {required && <span className="text-red-500 ml-1">*</span>}
          </label>
          <button
            type="button"
            onClick={() => setShowAdvanced(false)}
            className="text-xs text-blue-600 hover:text-blue-700"
          >
            Simple
          </button>
        </div>
      )}

      <input
        type="hidden"
        {...register(name, {
          required: required ? `${label || name} is required` : false,
        })}
      />

      <div className="grid grid-cols-2 gap-4">
        {/* Available fields */}
        <div className="border border-gray-300 rounded-md p-3">
          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
            Available Fields
          </h4>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {filteredFields
              .filter((f) => !selectedValues.includes(f.name))
              .map((field) => (
                <button
                  key={field.name}
                  type="button"
                  onClick={() => handleToggleField(field.name)}
                  disabled={disabled}
                  className="w-full text-left px-2 py-1.5 text-sm rounded hover:bg-blue-50 text-gray-700 transition-colors disabled:opacity-50"
                >
                  <span className="text-xs mr-1">
                    {field.type === 'dimension' ? '📊' : '📈'}
                  </span>
                  {field.title || field.name}
                </button>
              ))}
          </div>
        </div>

        {/* Selected fields */}
        <div className="border border-gray-300 rounded-md p-3 bg-blue-50/30">
          <h4 className="text-xs font-semibold text-gray-500 uppercase mb-2">
            Selected Fields
          </h4>
          <div className="space-y-1 max-h-60 overflow-y-auto">
            {selectedValues.map((fieldName) => {
              const field = fields.find((f) => f.name === fieldName);
              return (
                <div
                  key={fieldName}
                  className="flex items-center justify-between px-2 py-1.5 bg-white rounded text-sm"
                >
                  <span className="text-gray-700">
                    <span className="text-xs mr-1">
                      {field?.type === 'dimension' ? '📊' : '📈'}
                    </span>
                    {field?.title || fieldName}
                  </span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={() => handleRemoveField(fieldName)}
                      className="text-red-600 hover:text-red-800"
                    >
                      ×
                    </button>
                  )}
                </div>
              );
            })}
            {selectedValues.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">
                Click fields to add them
              </p>
            )}
          </div>
        </div>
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
