import { ReactNode } from 'react';

interface DemoContainerProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export const DemoContainer = ({ title, description, children }: DemoContainerProps) => {
  return (
    <div className="ui-container ui-spaced">
      <h1 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '6px' }}>{title}</h1>
      {description && (
        <p className="ui-muted" style={{ marginBottom: '24px', fontSize: '16px' }}>{description}</p>
      )}
      <div className="ui-stack">
        {children}
      </div>
    </div>
  );
};
