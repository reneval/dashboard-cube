import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useFormContext } from 'react-hook-form';

export interface FormSelectOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface FormSelectProps {
  name: string;
  label?: string;
  placeholder?: string;
  options: FormSelectOption[];
  disabled?: boolean;
  required?: boolean;
  helpText?: string;
  searchable?: boolean;
  className?: string;
  onChange?: (value: string) => void;
}

export const FormSelect: React.FC<FormSelectProps> = ({
  name,
  label,
  placeholder = 'Select an option...',
  options,
  disabled = false,
  required = false,
  helpText,
  searchable = false,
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
  const [searchTerm, setSearchTerm] = useState('');
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});
  const dropdownContentRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const currentValue = watch(name);
  const error = errors[name]?.message as string | undefined;

  // Filter options based on search term
  const filteredOptions = searchable && searchTerm
    ? options.filter(
        (option) =>
          option.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
          option.value.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : options;

  // Get selected option label
  const selectedOption = options.find((opt) => opt.value === currentValue);
  const selectedLabel = selectedOption?.label || placeholder;

  // Calculate dropdown position using fixed positioning (for portal)
  const updateDropdownPosition = () => {
    if (buttonRef.current) {
      const buttonRect = buttonRef.current.getBoundingClientRect();
      const dropdownHeight = 240; // max-h-60 = 240px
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

  // Close dropdown when clicking outside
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
        setSearchTerm('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleSelect = (value: string) => {
    setValue(name, value, { shouldValidate: true, shouldDirty: true });
    if (onChange) {
      onChange(value);
    }
    setIsOpen(false);
    setSearchTerm('');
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
          })}
        />

        {/* Trigger button */}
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
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-invalid={!!error}
        >
          <span className={currentValue ? 'text-gray-900' : 'text-gray-400'}>
            {selectedLabel}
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

        {/* Dropdown (rendered via portal) */}
        {isOpen &&
          createPortal(
            <div ref={dropdownContentRef} style={dropdownStyle} className="bg-white border border-gray-300 rounded-md shadow-lg overflow-auto">
            {searchable && (
              <div className="p-2 border-b border-gray-200 sticky top-0 bg-white">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            )}

            <ul role="listbox" className="py-1">
              {filteredOptions.length === 0 && (
                <li className="px-3 py-2 text-sm text-gray-500">No options found</li>
              )}

              {filteredOptions.map((option) => (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={currentValue === option.value}
                  className={`
                    px-3 py-2 cursor-pointer
                    ${option.disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-blue-50'}
                    ${currentValue === option.value ? 'bg-blue-100 text-blue-900' : 'text-gray-900'}
                  `}
                  onClick={() => !option.disabled && handleSelect(option.value)}
                >
                  <div className="font-medium">{option.label}</div>
                  {option.description && (
                    <div className="text-sm text-gray-500 mt-0.5">{option.description}</div>
                  )}
                </li>
              ))}
            </ul>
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
