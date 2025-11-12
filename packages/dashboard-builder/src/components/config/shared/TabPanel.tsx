import React, { useState } from 'react';
import { cn } from '../../../utils/cn';
import { Badge } from './Badge';

/**
 * TabPanel - Enhanced tabbed navigation component
 *
 * Features:
 * - Icon support (emoji or ReactNode)
 * - Badge support for validation status
 * - Smooth transitions between tabs
 * - Keyboard navigation (arrow keys)
 * - Active tab indicator with animation
 *
 * @example
 * <TabPanel
 *   tabs={[
 *     {
 *       id: 'basic',
 *       label: 'Basic',
 *       icon: <SettingsIcon />,
 *       badge: { count: 2, variant: 'error' },
 *       content: <BasicConfig />
 *     }
 *   ]}
 *   defaultTab="basic"
 * />
 */

export interface TabBadge {
  count: number;
  variant?: 'default' | 'error' | 'warning' | 'success' | 'info';
}

export interface Tab {
  id: string;
  label: string;
  content: React.ReactNode;
  icon?: React.ReactNode | string;
  badge?: TabBadge;
  disabled?: boolean;
  description?: string;
}

export interface TabPanelProps {
  tabs: Tab[];
  defaultTab?: string;
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  className?: string;
}

export const TabPanel: React.FC<TabPanelProps> = ({
  tabs,
  defaultTab,
  activeTab: controlledActiveTab,
  onTabChange,
  className = '',
}) => {
  const [internalActiveTab, setInternalActiveTab] = useState(
    defaultTab || tabs[0]?.id
  );

  const activeTab = controlledActiveTab !== undefined ? controlledActiveTab : internalActiveTab;

  const handleTabClick = (tabId: string) => {
    if (controlledActiveTab === undefined) {
      setInternalActiveTab(tabId);
    }
    onTabChange?.(tabId);
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    const enabledTabs = tabs.filter(t => !t.disabled);
    const currentEnabledIndex = enabledTabs.findIndex(t => t.id === tabs[currentIndex].id);

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIndex = (currentEnabledIndex + 1) % enabledTabs.length;
      handleTabClick(enabledTabs[nextIndex].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIndex = (currentEnabledIndex - 1 + enabledTabs.length) % enabledTabs.length;
      handleTabClick(enabledTabs[prevIndex].id);
    }
  };

  const activeTabContent = tabs.find((tab) => tab.id === activeTab)?.content;

  const renderIcon = (icon: React.ReactNode | string | undefined) => {
    if (!icon) return null;

    if (typeof icon === 'string') {
      return <span className="text-base">{icon}</span>;
    }

    return icon;
  };

  const getBadgeVariant = (variant?: string) => {
    switch (variant) {
      case 'error':
        return 'error' as const;
      case 'warning':
        return 'warning' as const;
      case 'success':
        return 'success' as const;
      case 'info':
        return 'info' as const;
      default:
        return 'default' as const;
    }
  };

  return (
    <div className={cn('tab-panel', className)}>
      {/* Tab Navigation */}
      <div className="border-b border-border bg-muted/20">
        <div className="flex gap-1 px-1" role="tablist">
          {tabs.map((tab, index) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`tabpanel-${tab.id}`}
                aria-disabled={tab.disabled}
                tabIndex={isActive ? 0 : -1}
                onClick={() => !tab.disabled && handleTabClick(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                disabled={tab.disabled}
                title={tab.description}
                className={cn(
                  'relative px-4 py-3 text-sm font-medium transition-all duration-200',
                  'border-b-2 -mb-px rounded-t-lg',
                  'disabled:opacity-50 disabled:cursor-not-allowed',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  isActive
                    ? 'border-primary text-primary bg-background shadow-sm'
                    : 'border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50 hover:border-border'
                )}
              >
                <div className="flex items-center gap-2">
                  {/* Icon */}
                  {tab.icon && (
                    <div className={cn(
                      'flex-shrink-0 transition-transform duration-200',
                      isActive && 'scale-110'
                    )}>
                      {renderIcon(tab.icon)}
                    </div>
                  )}

                  {/* Label */}
                  <span>{tab.label}</span>

                  {/* Badge */}
                  {tab.badge && tab.badge.count > 0 && (
                    <Badge
                      variant={getBadgeVariant(tab.badge.variant)}
                      className="text-xs min-w-[20px] h-5 flex items-center justify-center"
                    >
                      {tab.badge.count}
                    </Badge>
                  )}
                </div>

                {/* Active indicator */}
                {isActive && (
                  <div
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full animate-in fade-in slide-in-from-bottom-2 duration-200"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div
        id={`tabpanel-${activeTab}`}
        role="tabpanel"
        aria-labelledby={`tab-${activeTab}`}
        className="tab-content py-6 animate-in fade-in duration-200"
      >
        {activeTabContent}
      </div>
    </div>
  );
};
