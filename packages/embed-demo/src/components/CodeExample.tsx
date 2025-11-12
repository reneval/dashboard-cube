import { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Copy, Check } from 'lucide-react';

interface CodeExampleProps {
  code: string;
  language?: string;
  title?: string;
}

export const CodeExample = ({ code, language = 'typescript', title }: CodeExampleProps) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ marginBottom: '1.5rem' }}>
      {title && (
        <h3 className="ui-text-base ui-font-semibold" style={{ marginBottom: '0.5rem' }}>
          {title}
        </h3>
      )}
      <div className="ui-codeblock">
        <button
          onClick={copyToClipboard}
          className="ui-btn ui-success copy ui-btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          {copied ? (
            <>
              <Check size={14} />
              Copied!
            </>
          ) : (
            <>
              <Copy size={14} />
              Copy
            </>
          )}
        </button>
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{
            margin: 0,
            padding: 0,
            background: 'transparent',
            fontSize: '13px',
            lineHeight: '1.6',
          }}
          codeTagProps={{
            style: {
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
            }
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>
    </div>
  );
};
