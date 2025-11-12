import React, { useState, useRef, useEffect } from 'react';
import { cn } from '../../../utils/cn';
import { Badge } from './Badge';

/**
 * FieldPicker - Searchable field picker with autocomplete
 *
 * Features:
 * - Autocomplete dropdown with field suggestions
 * - Field type badges (dimension/measure)
 * - Keyboard navigation (arrow keys, enter, escape)
 * - Click outside to close
 * - Accessible with ARIA attributes
 *
 * @example
 * <FieldPicker
 *   value={selectedField}
 *   onChange={setSelectedField}
 *   fields={cubeFields}
 *   placeholder="Select a field..."
 * />
 */

export interface FieldOption {
  name: string;
  title?: string;
  type: 'dimension' | 'measure' | 'time';
  dataType?: string;
  description?: string;
}

export interface FieldPickerProps {
  value: string;
  onChange: (value: string) => void;
  fields: FieldOption[];
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export const FieldPicker: React.FC<FieldPickerProps> = ({
  value,
  onChange,
  fields,
  placeholder = 'Select a field...',
  disabled = false,
  className,
  error = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Filter fields based on search term
  const filteredFields = fields.filter((field) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      field.name.toLowerCase().includes(searchLower) ||
      field.title?.toLowerCase().includes(searchLower) ||
      field.description?.toLowerCase().includes(searchLower)
    );
  });

  // Get currently selected field
  const selectedField = fields.find((f) => f.name === value);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchTerm('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Scroll focused item into view
  useEffect(() => {
    if (isOpen && focusedIndex >= 0 && listRef.current) {
      const focusedElement = listRef.current.children[focusedIndex] as HTMLElement;
      if (focusedElement) {
        focusedElement.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [focusedIndex, isOpen]);

  const handleSelect = (field: FieldOption) => {
    onChange(field.name);
    setIsOpen(false);
    setSearchTerm('');
    setFocusedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!isOpen) {
          setIsOpen(true);
        } else {
          setFocusedIndex((prev) =>
            prev < filteredFields.length - 1 ? prev + 1 : prev
          );
        }
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (isOpen) {
          setFocusedIndex((prev) => (prev > 0 ? prev - 1 : 0));
        }
        break;

      case 'Enter':
        e.preventDefault();
        if (isOpen && focusedIndex >= 0 && filteredFields[focusedIndex]) {
          handleSelect(filteredFields[focusedIndex]);
        } else if (!isOpen) {
          setIsOpen(true);
        }
        break;

      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        setSearchTerm('');
        setFocusedIndex(-1);
        break;

      case 'Tab':
        setIsOpen(false);
        setSearchTerm('');
        break;
    }
  };

  const getFieldTypeBadge = (type: FieldOption['type']) => {
    switch (type) {
      case 'dimension':
        return <Badge variant="info" className="text-xs">Dimension</Badge>;
      case 'measure':
        return <Badge variant="success" className="text-xs">Measure</Badge>;
      case 'time':
        return <Badge variant="secondary" className="text-xs">Time</Badge>;
      default:
        return null;
    }
  };

  const getFieldTypeIcon = (type: FieldOption['type']) => {
    switch (type) {
      case 'dimension':
        return (
          <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
        );
      case 'measure':
        return (
          <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        );
      case 'time':
        return (
          <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Input */}
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 text-sm border rounded-lg cursor-text transition-all duration-150',
          'bg-background',
          error
            ? 'border-destructive focus-within:ring-2 focus-within:ring-destructive'
            : 'border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-ring',
          disabled && 'opacity-50 cursor-not-allowed bg-muted/50',
          isOpen && 'ring-2 ring-ring'
        )}
        onClick={() => !disabled && inputRef.current?.focus()}
      >
        {/* Field type icon */}
        {selectedField && !isOpen && (
          <div className="flex-shrink-0">
            {getFieldTypeIcon(selectedField.type)}
          </div>
        )}

        {/* Search icon when open */}
        {isOpen && (
          <div className="flex-shrink-0">
            <svg className="w-4 h-4 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        )}

        {/* Input or selected value */}
        {isOpen ? (
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setFocusedIndex(-1);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="flex-1 bg-transparent focus:outline-none text-foreground placeholder:text-muted-foreground"
            aria-label="Search fields"
            aria-autocomplete="list"
            aria-controls="field-picker-list"
            aria-expanded={isOpen}
            role="combobox"
          />
        ) : (
          <div
            className={cn(
              'flex-1 truncate',
              selectedField ? 'text-foreground' : 'text-muted-foreground'
            )}
            onClick={() => !disabled && setIsOpen(true)}
          >
            {selectedField?.title || selectedField?.name || placeholder}
          </div>
        )}

        {/* Clear button */}
        {value && !disabled && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
              setSearchTerm('');
            }}
            className="flex-shrink-0 p-0.5 hover:bg-muted rounded transition-colors"
            aria-label="Clear selection"
          >
            <svg className="w-3.5 h-3.5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}

        {/* Dropdown arrow */}
        <div className="flex-shrink-0">
          <svg
            className={cn(
              'w-4 h-4 text-muted-foreground transition-transform duration-200',
              isOpen && 'rotate-180'
            )}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Dropdown */}
      {isOpen && !disabled && (
        <ul
          ref={listRef}
          id="field-picker-list"
          role="listbox"
          className="absolute z-50 mt-2 w-full max-h-64 overflow-auto bg-background border border-border rounded-lg shadow-xl animate-in fade-in slide-in-from-top-2 duration-200"
        >
          {filteredFields.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground">
              <svg className="w-8 h-8 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              No fields found
            </li>
          ) : (
            filteredFields.map((field, index) => (
              <li
                key={field.name}
                role="option"
                aria-selected={field.name === value}
                className={cn(
                  'px-3 py-2.5 cursor-pointer transition-colors border-b border-border last:border-0',
                  'hover:bg-muted',
                  focusedIndex === index && 'bg-muted',
                  field.name === value && 'bg-primary/10'
                )}
                onClick={() => handleSelect(field)}
                onMouseEnter={() => setFocusedIndex(index)}
              >
                <div className="flex items-start gap-2">
                  <div className="flex-shrink-0 mt-0.5">
                    {getFieldTypeIcon(field.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-sm font-medium text-foreground truncate">
                        {field.title || field.name}
                      </span>
                      {getFieldTypeBadge(field.type)}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono truncate">
                      {field.name}
                    </div>
                    {field.description && (
                      <div className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {field.description}
                      </div>
                    )}
                  </div>
                  {field.name === value && (
                    <div className="flex-shrink-0">
                      <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                  )}
                </div>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
};
