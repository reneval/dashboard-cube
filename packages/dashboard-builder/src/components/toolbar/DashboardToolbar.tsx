import React, { useState } from 'react';
import { useDashboardStore } from '../../stores/dashboardStore';
import { useDataContextStore } from '../../stores/dataContextStore';
import { DashboardPicker } from '../dashboard/DashboardPicker';
import { CreateDashboardModal } from '../dashboard/CreateDashboardModal';

interface DashboardToolbarProps {
  onShowWidgetPalette?: () => void;
  onShowFilters?: () => void;
  onSave?: () => void | Promise<void>;
  onCancel?: () => void;
  onExport?: () => void;
  onShare?: () => void;
  onBackToTemplates?: () => void;
  onBrowseDashboards?: () => void;
  className?: string;
}

export const DashboardToolbar: React.FC<DashboardToolbarProps> = ({
  onShowWidgetPalette,
  onShowFilters,
  onSave,
  onCancel,
  onExport,
  onShare,
  onBackToTemplates,
  onBrowseDashboards,
  className = '',
}) => {
  const {
    currentDashboard,
    isEditing,
    isDirty,
    setIsEditing,
    saveDashboard,
    isSaving: storeSaving,
  } = useDashboardStore();

  const { hasPermission } = useDataContextStore();

  const [showShareModal, setShowShareModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const isSaving = storeSaving;

  const canEdit = hasPermission('dashboard', 'update');
  const canShare = hasPermission('dashboard', 'share');

  const handleSave = async () => {
    if (onSave) {
      // Use custom save handler from props
      await onSave();
    } else {
      // Use default save behavior
      try {
        await saveDashboard();
      } catch (error) {
        console.error('Failed to save dashboard:', error);
        alert(`Failed to save dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  };

  const handleExport = () => {
    if (onExport) {
      // Use custom export handler from props
      onExport();
    } else {
      // Use default export behavior
      if (!currentDashboard) return;

      const dataStr = JSON.stringify(currentDashboard, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
      const exportFileDefaultName = `dashboard-${currentDashboard.id}.json`;

      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      // Default: just exit edit mode
      setIsEditing(false);
    }
  };

  const handleShare = () => {
    if (onShare) {
      onShare();
    } else {
      setShowShareModal(true);
    }
  };

  if (!currentDashboard) {
    return null;
  }

  return (
    <div className={`dashboard-toolbar bg-background border-b border-border ${className}`}>
      <div className="flex items-center justify-between px-6 py-3">
        {/* Left Side - Dashboard Info */}
        <div className="flex items-center gap-4">
          {/* Back to Templates Button */}
          {onBackToTemplates && (
            <button
              onClick={onBackToTemplates}
              className="px-3 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
              title="Back to Templates"
            >
              ← Back
            </button>
          )}

          {/* Dashboard Picker */}
          <DashboardPicker
            onCreateNew={() => setShowCreateModal(true)}
            onBrowseAll={onBrowseDashboards}
          />

          {isDirty && (
            <span className="px-2 py-1 text-xs bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200 rounded">
              Unsaved changes
            </span>
          )}
        </div>

        {/* Right Side - Actions */}
        <div className="flex items-center gap-2">
          {/* Filter Button */}
          {onShowFilters && (
            <button
              onClick={onShowFilters}
              className="px-3 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
              title="Filters"
            >
              🔍 Filters
            </button>
          )}

          {/* Edit Mode Toggle */}
          {canEdit && (
            <>
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
                >
                  ✎ Edit
                </button>
              ) : (
                <>
                  {/* Add Widget Button */}
                  {onShowWidgetPalette && (
                    <button
                      onClick={onShowWidgetPalette}
                      className="px-3 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
                    >
                      + Add Widget
                    </button>
                  )}

                  {/* Save Button */}
                  <button
                    onClick={handleSave}
                    disabled={!isDirty || isSaving}
                    className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {isSaving ? 'Saving...' : '💾 Save'}
                  </button>

                  {/* Cancel/Done Editing */}
                  <button
                    onClick={handleCancel}
                    className="px-4 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
                  >
                    {isDirty ? '✕ Cancel' : '✓ Done'}
                  </button>
                </>
              )}
            </>
          )}

          {/* Share Button */}
          {canShare && !isEditing && (
            <button
              onClick={handleShare}
              className="px-3 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
              title="Share"
            >
              🔗 Share
            </button>
          )}

          {/* Export Button */}
          {!isEditing && (
            <button
              onClick={handleExport}
              className="px-3 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
              title="Export"
            >
              📥 Export
            </button>
          )}

          {/* More Options */}
          <MoreOptionsMenu />
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <ShareModal
          dashboardId={currentDashboard.id}
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* Create Dashboard Modal */}
      <CreateDashboardModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
};

const MoreOptionsMenu: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { currentDashboard, cloneDashboardById, deleteDashboardById } = useDashboardStore();

  const handleDuplicate = async () => {
    if (!currentDashboard) return;

    try {
      await cloneDashboardById(currentDashboard.id);
      alert('Dashboard duplicated successfully!');
    } catch (error) {
      console.error('Failed to duplicate dashboard:', error);
      alert(`Failed to duplicate dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    setIsOpen(false);
  };

  const handleDelete = async () => {
    if (!currentDashboard) return;

    if (!confirm(`Are you sure you want to delete "${currentDashboard.name}"? This cannot be undone.`)) {
      return;
    }

    try {
      await deleteDashboardById(currentDashboard.id);
      // Dashboard will be cleared from store automatically
    } catch (error) {
      console.error('Failed to delete dashboard:', error);
      alert(`Failed to delete dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 border border-border rounded hover:bg-muted transition-colors"
        title="More options"
      >
        ⋮
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-48 bg-background border border-border rounded-lg shadow-lg z-20">
            <button
              onClick={handleDuplicate}
              className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors"
            >
              📋 Duplicate
            </button>
            <button
              onClick={() => {
                // TODO: View history
                setIsOpen(false);
              }}
              className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors"
            >
              🕐 View History
            </button>
            <button
              onClick={() => {
                // TODO: Dashboard settings
                setIsOpen(false);
              }}
              className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors"
            >
              ⚙️ Settings
            </button>
            <div className="border-t border-border my-1" />
            <button
              onClick={handleDelete}
              className="w-full px-4 py-2 text-left text-sm text-destructive hover:bg-destructive/10 transition-colors"
            >
              🗑️ Delete
            </button>
          </div>
        </>
      )}
    </div>
  );
};

interface ShareModalProps {
  dashboardId: string;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ dashboardId, onClose }) => {
  const [shareUrl, setShareUrl] = useState('');
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    // Generate share URL
    const url = `${window.location.origin}/dashboard/${dashboardId}`;
    setShareUrl(url);
  }, [dashboardId]);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Share Dashboard</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded transition-colors"
          >
            ×
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Share Link</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={shareUrl}
                readOnly
                className="flex-1 px-3 py-2 text-sm border border-border rounded bg-muted"
              />
              <button
                onClick={handleCopy}
                className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 transition-colors"
              >
                {copied ? '✓ Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Permissions</label>
            <select className="w-full px-3 py-2 text-sm border border-border rounded bg-background">
              <option value="view">Can View</option>
              <option value="edit">Can Edit</option>
            </select>
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
