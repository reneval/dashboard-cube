import React from 'react';

/**
 * CodeEditor - Simple code editor component (textarea-based)
 * Will be enhanced with Monaco Editor (@monaco-editor/react) when dependency is added
 *
 * @example
 * <CodeEditor
 *   value={sqlQuery}
 *   onChange={setSqlQuery}
 *   language="sql"
 *   height={200}
 * />
 */

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: 'sql' | 'javascript' | 'json' | 'css';
  height?: number;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  language = 'sql',
  height = 200,
  placeholder,
  disabled = false,
  className = '',
}) => {
  // Simple textarea implementation for now
  // TODO: Replace with Monaco Editor when @monaco-editor/react is installed

  return (
    <div className={`code-editor ${className}`}>
      <div className="relative">
        {/* Language Badge */}
        <div className="absolute top-2 right-2 z-10">
          <span className="px-2 py-1 text-xs font-mono bg-muted text-muted-foreground rounded">
            {language.toUpperCase()}
          </span>
        </div>

        {/* Editor Textarea */}
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          className={`
            w-full px-4 py-3 text-sm font-mono
            border border-border rounded-lg
            bg-muted/30 text-foreground
            focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
            disabled:opacity-50 disabled:cursor-not-allowed
            resize-none
          `}
          style={{ height: `${height}px` }}
          spellCheck={false}
        />

        {/* Line Numbers (Optional Enhancement) */}
        <div className="absolute left-0 top-0 bottom-0 w-12 bg-muted/50 border-r border-border rounded-l-lg pointer-events-none">
          <div className="text-xs text-muted-foreground font-mono py-3 text-center space-y-[1.15rem]">
            {value.split('\n').map((_, index) => (
              <div key={index}>{index + 1}</div>
            ))}
          </div>
        </div>
      </div>

      {/* Editor Actions */}
      <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
        <div>
          Lines: {value.split('\n').length} | Characters: {value.length}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              // Format code (basic implementation)
              const formatted = value.trim();
              onChange(formatted);
            }}
            disabled={disabled}
            className="px-2 py-1 hover:text-foreground transition-colors disabled:opacity-50"
          >
            Format
          </button>
          <button
            type="button"
            onClick={() => onChange('')}
            disabled={disabled}
            className="px-2 py-1 hover:text-destructive transition-colors disabled:opacity-50"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
};
