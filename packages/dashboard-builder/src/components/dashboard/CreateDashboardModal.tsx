import React, { useState } from 'react';
import { useDashboardStore } from '../../stores/dashboardStore';

export interface CreateDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (dashboardId: string) => void;
}

export const CreateDashboardModal: React.FC<CreateDashboardModalProps> = ({
  isOpen,
  onClose,
  onCreated,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { createNewDashboard, isSaving } = useDashboardStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Dashboard name is required');
      return;
    }

    try {
      const dashboard = await createNewDashboard(name.trim(), description.trim() || undefined);

      // Reset form
      setName('');
      setDescription('');

      // Notify parent
      if (onCreated) {
        onCreated(dashboard.id);
      }

      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create dashboard');
    }
  };

  const handleClose = () => {
    setName('');
    setDescription('');
    setError(null);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg shadow-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Create New Dashboard</h2>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-muted rounded transition-colors"
            disabled={isSaving}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name Field */}
          <div>
            <label htmlFor="dashboard-name" className="block text-sm font-medium text-foreground mb-2">
              Dashboard Name <span className="text-red-500">*</span>
            </label>
            <input
              id="dashboard-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="My Dashboard"
              maxLength={255}
              disabled={isSaving}
              autoFocus
            />
          </div>

          {/* Description Field */}
          <div>
            <label htmlFor="dashboard-description" className="block text-sm font-medium text-foreground mb-2">
              Description
            </label>
            <textarea
              id="dashboard-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="A brief description of this dashboard..."
              rows={3}
              maxLength={1000}
              disabled={isSaving}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="px-3 py-2 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-2 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-sm border border-border rounded hover:bg-muted transition-colors"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              disabled={isSaving || !name.trim()}
            >
              {isSaving ? 'Creating...' : 'Create Dashboard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
