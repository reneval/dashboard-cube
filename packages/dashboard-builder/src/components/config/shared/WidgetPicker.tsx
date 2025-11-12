import React, { useState, useRef, useEffect } from 'react';
import { cn } from '../../../utils/cn';
import type { Widget } from '@dashboard/core';
import { Badge } from './Badge';

/**
 * WidgetPicker - Searchable widget picker for selecting target widgets
 *
 * Features:
 * - Autocomplete dropdown with widget suggestions
 * - Widget type badges
 * - Multi-select support (comma-separated IDs)
 * - Keyboard navigation
 * - Shows widget title and type
 * - Excludes current widget from selection
 *
 * @example
 * <WidgetPicker
 *   value="widget-1,widget-2"
 *   onChange={setValue}
 *   widgets={availableWidgets}
 *   currentWidgetId={currentWidget.id}
 *   multiSelect
 * />
 */

export interface WidgetPickerProps {
  value: string;
  onChange: (value: string) => void;
  widgets: Widget[];
  currentWidgetId?: string;
  multiSelect?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

export const WidgetPicker: React.FC<WidgetPickerProps> = ({
  value,
  onChange,
  widgets,
  currentWidgetId,
  multiSelect = false,
  placeholder = 'Select widget(s)...',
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

  // Parse selected widget IDs
  const selectedIds = value ? value.split(',').map((id) => id.trim()).filter(Boolean) : [];

  // Filter widgets (exclude current widget)
  const availableWidgets = widgets.filter((w) => w.id !== currentWidgetId);

  // Filter by search term
  const filteredWidgets = availableWidgets.filter((widget) => {
    const searchLower = searchTerm.toLowerCase();
    return (
      widget.id.toLowerCase().includes(searchLower) ||
      widget.title.toLowerCase().includes(searchLower) ||
      widget.type.toLowerCase().includes(searchLower)
    );
  });

  // Get selected widgets
  const selectedWidgets = availableWidgets.filter((w) => selectedIds.includes(w.id));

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

  const handleSelect = (widget: Widget) => {
    if (multiSelect) {
      // Toggle selection
      const isSelected = selectedIds.includes(widget.id);
      const newIds = isSelected
        ? selectedIds.filter((id) => id !== widget.id)
        : [...selectedIds, widget.id];
      onChange(newIds.join(', '));
    } else {
      // Single select
      onChange(widget.id);
      setIsOpen(false);
      setSearchTerm('');
      setFocusedIndex(-1);
    }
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
            prev < filteredWidgets.length - 1 ? prev + 1 : prev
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
        if (isOpen && focusedIndex >= 0 && filteredWidgets[focusedIndex]) {
          handleSelect(filteredWidgets[focusedIndex]);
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

  const getWidgetTypeBadge = (type: Widget['type']) => {
    switch (type) {
      case 'chart':
        return <Badge variant="info" className="text-xs">Chart</Badge>;
      case 'table':
        return <Badge variant="success" className="text-xs">Table</Badge>;
      case 'metric':
        return <Badge variant="secondary" className="text-xs">Metric</Badge>;
      case 'filter':
        return <Badge variant="default" className="text-xs">Filter</Badge>;
      default:
        return <Badge variant="default" className="text-xs">{type}</Badge>;
    }
  };

  const getWidgetTypeIcon = (type: Widget['type']) => {
    switch (type) {
      case 'chart':
        return (
          <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        );
      case 'table':
        return (
          <svg className="w-3.5 h-3.5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        );
      case 'metric':
        return (
          <svg className="w-3.5 h-3.5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          </svg>
        );
      default:
        return (
          <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
          </svg>
        );
    }
  };

  const removeWidget = (widgetId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newIds = selectedIds.filter((id) => id !== widgetId);
    onChange(newIds.join(', '));
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Input */}
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-2 text-sm border rounded-lg cursor-text transition-all duration-150',
          'bg-background min-h-[42px]',
          error
            ? 'border-destructive focus-within:ring-2 focus-within:ring-destructive'
            : 'border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-ring',
          disabled && 'opacity-50 cursor-not-allowed bg-muted/50',
          isOpen && 'ring-2 ring-ring'
        )}
        onClick={() => !disabled && inputRef.current?.focus()}
      >
        {/* Selected widgets (chips) */}
        {multiSelect && selectedWidgets.length > 0 && !isOpen && (
          <div className="flex flex-wrap gap-1">
            {selectedWidgets.map((widget) => (
              <div
                key={widget.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-primary/10 text-primary rounded text-xs"
              >
                {getWidgetTypeIcon(widget.type)}
                <span className="max-w-[150px] truncate">{widget.title}</span>
                <button
                  type="button"
                  onClick={(e) => removeWidget(widget.id, e)}
                  className="ml-0.5 hover:bg-primary/20 rounded p-0.5"
                  aria-label={`Remove ${widget.title}`}
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Single selection display */}
        {!multiSelect && selectedWidgets.length > 0 && !isOpen && (
          <div className="flex items-center gap-2 flex-1">
            {getWidgetTypeIcon(selectedWidgets[0].type)}
            <span className="flex-1 truncate text-foreground">{selectedWidgets[0].title}</span>
          </div>
        )}

        {/* Search input */}
        {(isOpen || (!multiSelect && selectedWidgets.length === 0) || (multiSelect && true)) && (
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setFocusedIndex(-1);
              if (!isOpen) setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={selectedIds.length === 0 ? placeholder : ''}
            disabled={disabled}
            className={cn(
              'flex-1 bg-transparent focus:outline-none text-foreground placeholder:text-muted-foreground min-w-[100px]',
              (multiSelect && selectedWidgets.length > 0 && !isOpen) && 'hidden'
            )}
            aria-label="Search widgets"
            aria-autocomplete="list"
            aria-controls="widget-picker-list"
            aria-expanded={isOpen}
            role="combobox"
          />
        )}

        {/* Clear button */}
        {value && !disabled && !isOpen && (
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
          id="widget-picker-list"
          role="listbox"
          aria-multiselectable={multiSelect}
          className="absolute z-50 mt-2 w-full max-h-64 overflow-auto bg-background border border-border rounded-lg shadow-xl animate-in fade-in slide-in-from-top-2 duration-200"
        >
          {filteredWidgets.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground">
              <svg className="w-8 h-8 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
              </svg>
              No widgets found
            </li>
          ) : (
            filteredWidgets.map((widget, index) => {
              const isSelected = selectedIds.includes(widget.id);
              return (
                <li
                  key={widget.id}
                  role="option"
                  aria-selected={isSelected}
                  className={cn(
                    'px-3 py-2.5 cursor-pointer transition-colors border-b border-border last:border-0',
                    'hover:bg-muted',
                    focusedIndex === index && 'bg-muted',
                    isSelected && 'bg-primary/10'
                  )}
                  onClick={() => handleSelect(widget)}
                  onMouseEnter={() => setFocusedIndex(index)}
                >
                  <div className="flex items-start gap-2">
                    {/* Checkbox for multi-select */}
                    {multiSelect && (
                      <div className="flex-shrink-0 mt-0.5">
                        <div
                          className={cn(
                            'w-4 h-4 rounded border-2 flex items-center justify-center transition-all',
                            isSelected
                              ? 'bg-primary border-primary'
                              : 'border-border bg-background'
                          )}
                        >
                          {isSelected && (
                            <svg className="w-3 h-3 text-primary-foreground" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex-shrink-0 mt-0.5">
                      {getWidgetTypeIcon(widget.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-sm font-medium text-foreground truncate">
                          {widget.title}
                        </span>
                        {getWidgetTypeBadge(widget.type)}
                      </div>
                      <div className="text-xs text-muted-foreground font-mono truncate">
                        {widget.id}
                      </div>
                    </div>

                    {!multiSelect && isSelected && (
                      <div className="flex-shrink-0">
                        <svg className="w-4 h-4 text-primary" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
};
