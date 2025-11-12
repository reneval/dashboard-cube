import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dashboardApi } from '../services/api';
import type { Dashboard } from '@dashboard/core/types/dashboard.types';
import {
  LayoutDashboard,
  Plus,
  Search,
  Grid3x3,
  List,
  Filter,
  Edit2,
  Trash2,
  ExternalLink,
  Copy,
  MoreVertical,
  Clock,
  Eye,
  Loader2,
  AlertCircle,
  Calendar,
  TrendingUp,
} from 'lucide-react';
import { DemoContainer } from '../components/DemoContainer';

type ViewMode = 'grid' | 'list';
type SortBy = 'recent' | 'name' | 'created';

interface CreateDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (dashboardId: string) => void;
}

const CreateDashboardModal = ({ isOpen, onClose, onCreated }: CreateDashboardModalProps) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data: Partial<Dashboard>) => dashboardApi.createDashboard(data),
    onSuccess: (newDashboard) => {
      // Invalidate and refetch dashboards list
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      onCreated(newDashboard.id);
      onClose();
      setName('');
      setDescription('');
    },
    onError: (err: Error) => {
      setError(err.message || 'Failed to create dashboard');
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    createMutation.mutate({
      name,
      description,
      widgets: [],
      layout: [],
      globalFilters: [],
    });
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 'var(--space-5)',
      }}
      onClick={onClose}
    >
      <div
        className="ui-card ui-fade-in"
        style={{ width: '100%', maxWidth: 500 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-6)' }}>
          <h2 className="ui-text-xl ui-font-bold">Create New Dashboard</h2>
          <button onClick={onClose} className="ui-btn ui-ghost" style={{ padding: '8px' }}>
            ✕
          </button>
        </div>

        {error && (
          <div className="ui-info-box danger" style={{ marginBottom: 'var(--space-4)' }}>
            <AlertCircle className="ui-info-box-icon" />
            <div className="ui-info-box-content">{error}</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="ui-form-group">
            <label htmlFor="dashboard-name" className="ui-form-label">
              Dashboard Name
            </label>
            <input
              type="text"
              id="dashboard-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="ui-input"
              placeholder="e.g., Security Overview"
              autoFocus
            />
          </div>

          <div className="ui-form-group">
            <label htmlFor="dashboard-description" className="ui-form-label">
              Description (optional)
            </label>
            <textarea
              id="dashboard-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="ui-input"
              placeholder="Describe what this dashboard will show..."
              rows={3}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div className="ui-btn-group" style={{ justifyContent: 'flex-end', marginTop: 'var(--space-6)' }}>
            <button type="button" onClick={onClose} className="ui-btn" disabled={createMutation.isPending}>
              Cancel
            </button>
            <button type="submit" className="ui-btn ui-primary" disabled={createMutation.isPending}>
              {createMutation.isPending ? (
                <>
                  <Loader2 size={16} className="ui-spinner" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus size={16} />
                  Create Dashboard
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface DashboardCardProps {
  dashboard: Dashboard;
  viewMode: ViewMode;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onView: (id: string) => void;
  onDuplicate: (id: string) => void;
}

const DashboardCard = ({ dashboard, viewMode, onEdit, onDelete, onView, onDuplicate }: DashboardCardProps) => {
  const [showMenu, setShowMenu] = useState(false);
  const widgetCount = dashboard.widgets?.length || 0;
  const lastModified = dashboard.updatedAt ? new Date(dashboard.updatedAt).toLocaleDateString() : 'N/A';

  if (viewMode === 'list') {
    return (
      <div
        className="ui-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 'var(--space-4)',
          padding: 'var(--space-4)',
          transition: 'all 0.2s ease',
          cursor: 'pointer',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = 'var(--primary)';
          e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = 'var(--border)';
          e.currentTarget.style.boxShadow = 'none';
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            background: 'var(--primary-50)',
            color: 'var(--primary)',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <LayoutDashboard size={24} />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 className="ui-text-base ui-font-semibold" style={{ marginBottom: '2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {dashboard.name}
          </h3>
          <p className="ui-text-sm ui-muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {dashboard.description || 'No description'}
          </p>
        </div>

        <div className="ui-hstack" style={{ gap: 'var(--space-6)', flexShrink: 0 }}>
          <div className="ui-text-sm" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <LayoutDashboard size={14} className="ui-muted" />
            <span>{widgetCount} widgets</span>
          </div>
          <div className="ui-text-sm" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <Clock size={14} className="ui-muted" />
            <span>{lastModified}</span>
          </div>
        </div>

        <div className="ui-btn-group" style={{ gap: 'var(--space-1)' }}>
          <button onClick={() => onView(dashboard.id)} className="ui-btn ui-btn-sm" title="View">
            <Eye size={16} />
          </button>
          <button onClick={() => onEdit(dashboard.id)} className="ui-btn ui-btn-sm ui-primary" title="Edit">
            <Edit2 size={16} />
          </button>
          <button onClick={() => onDelete(dashboard.id)} className="ui-btn ui-btn-sm ui-danger" title="Delete">
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="ui-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.2s ease',
        cursor: 'pointer',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-md)';
        e.currentTarget.style.borderColor = 'var(--primary)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        e.currentTarget.style.borderColor = 'var(--border)';
      }}
    >
      <div style={{ position: 'absolute', top: 'var(--space-3)', right: 'var(--space-3)', zIndex: 1 }}>
        <button
          className="ui-btn ui-btn-sm"
          onClick={(e) => {
            e.stopPropagation();
            setShowMenu(!showMenu);
          }}
          style={{ background: 'var(--bg)', boxShadow: 'var(--shadow-sm)' }}
        >
          <MoreVertical size={16} />
        </button>
        {showMenu && (
          <div
            className="ui-card ui-fade-in"
            style={{
              position: 'absolute',
              top: 'calc(100% + 4px)',
              right: 0,
              minWidth: 160,
              padding: 'var(--space-2)',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 10,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => { onDuplicate(dashboard.id); setShowMenu(false); }}
              className="ui-btn ui-ghost"
              style={{ width: '100%', justifyContent: 'flex-start', gap: 'var(--space-2)' }}
            >
              <Copy size={16} />
              Duplicate
            </button>
            <button
              onClick={() => { onDelete(dashboard.id); setShowMenu(false); }}
              className="ui-btn ui-ghost ui-danger"
              style={{ width: '100%', justifyContent: 'flex-start', gap: 'var(--space-2)' }}
            >
              <Trash2 size={16} />
              Delete
            </button>
          </div>
        )}
      </div>

      <div
        style={{
          height: 140,
          background: 'linear-gradient(135deg, var(--primary-50) 0%, var(--bg-muted) 100%)',
          borderRadius: 'var(--radius-md)',
          marginBottom: 'var(--space-4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <LayoutDashboard size={48} style={{ color: 'var(--primary)', opacity: 0.3 }} />
        {widgetCount > 0 && (
          <div
            style={{
              position: 'absolute',
              bottom: 'var(--space-2)',
              right: 'var(--space-2)',
              background: 'var(--bg)',
              padding: '4px 8px',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.75rem',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <TrendingUp size={12} />
            {widgetCount} widgets
          </div>
        )}
      </div>

      <h3 className="ui-text-lg ui-font-semibold" style={{ marginBottom: 'var(--space-2)' }}>
        {dashboard.name}
      </h3>
      <p className="ui-text-sm ui-muted" style={{ marginBottom: 'var(--space-4)', flex: 1, minHeight: '2.5rem' }}>
        {dashboard.description || 'No description provided'}
      </p>

      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)', color: 'var(--text-muted)', fontSize: '0.75rem' }}>
        <Calendar size={14} />
        <span>Updated {lastModified}</span>
      </div>

      <div className="ui-btn-group" style={{ gap: 'var(--space-2)' }}>
        <button onClick={() => onView(dashboard.id)} className="ui-btn ui-btn-sm" style={{ flex: 1 }}>
          <Eye size={14} />
          View
        </button>
        <button onClick={() => onEdit(dashboard.id)} className="ui-btn ui-btn-sm ui-primary" style={{ flex: 1 }}>
          <Edit2 size={14} />
          Edit
        </button>
      </div>
    </div>
  );
};

export const Dashboards = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('recent');

  const { data: dashboardsData, isLoading, error } = useQuery({
    queryKey: ['dashboards'],
    queryFn: dashboardApi.getDashboards,
  });

  // Ensure dashboards is always an array
  const dashboards = Array.isArray(dashboardsData) ? dashboardsData : [];

  const deleteMutation = useMutation({
    mutationFn: dashboardApi.deleteDashboard,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
    },
  });

  const handleEdit = (dashboardId: string) => {
    navigate(`/dashboard-builder?id=${dashboardId}`);
  };

  const handleView = (dashboardId: string) => {
    navigate(`/basic-embedding?dashboard=${dashboardId}`);
  };

  const handleDelete = async (dashboardId: string) => {
    if (window.confirm('Are you sure you want to delete this dashboard?')) {
      try {
        await deleteMutation.mutateAsync(dashboardId);
      } catch (err) {
        alert('Failed to delete dashboard');
      }
    }
  };

  const handleDuplicate = async (dashboardId: string) => {
    const original = dashboards?.find(d => d.id === dashboardId);
    if (!original) return;

    try {
      const newDashboard = await dashboardApi.createDashboard({
        ...original,
        name: `${original.name} (Copy)`,
        id: undefined as any,
      });
      queryClient.invalidateQueries({ queryKey: ['dashboards'] });
      navigate(`/dashboard-builder?id=${newDashboard.id}`);
    } catch (err) {
      alert('Failed to duplicate dashboard');
    }
  };

  const handleDashboardCreated = (dashboardId: string) => {
    navigate(`/dashboard-builder?id=${dashboardId}`);
  };

  const filteredAndSortedDashboards = dashboards
    .filter((d) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        d.name?.toLowerCase().includes(query) ||
        d.description?.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return (a.name || '').localeCompare(b.name || '');
        case 'created':
          return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        case 'recent':
        default:
          return new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime();
      }
    });

  return (
    <DemoContainer
      title="My Dashboards"
      description="Create, manage, and organize your analytics dashboards"
    >
      <div className="ui-section">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)', marginBottom: 'var(--space-6)', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
            <Search size={18} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search dashboards..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="ui-input"
              style={{ paddingLeft: 40 }}
            />
          </div>

          <div className="ui-hstack" style={{ gap: 'var(--space-2)' }}>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="ui-select"
              style={{ width: 'auto' }}
            >
              <option value="recent">Recently Updated</option>
              <option value="name">Name</option>
              <option value="created">Date Created</option>
            </select>

            <div className="ui-btn-group">
              <button
                onClick={() => setViewMode('grid')}
                className={`ui-btn ui-btn-sm ${viewMode === 'grid' ? 'ui-primary' : ''}`}
                title="Grid view"
              >
                <Grid3x3 size={16} />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`ui-btn ui-btn-sm ${viewMode === 'list' ? 'ui-primary' : ''}`}
                title="List view"
              >
                <List size={16} />
              </button>
            </div>

            <button onClick={() => setShowCreateModal(true)} className="ui-btn ui-primary">
              <Plus size={18} />
              New Dashboard
            </button>
          </div>
        </div>

        {isLoading && (
          <div className="ui-loading">
            <Loader2 size={32} className="ui-spinner lg" />
            <div className="ui-text-base">Loading dashboards...</div>
          </div>
        )}

        {error && (
          <div className="ui-info-box danger">
            <AlertCircle className="ui-info-box-icon" />
            <div className="ui-info-box-content">
              Failed to load dashboards. Please try again.
            </div>
          </div>
        )}

        {!isLoading && !error && filteredAndSortedDashboards.length === 0 && !searchQuery && (
          <div className="ui-empty-state">
            <LayoutDashboard size={64} className="ui-empty-state-icon" />
            <div className="ui-empty-state-title">No dashboards yet</div>
            <div className="ui-empty-state-description">
              Create your first dashboard to start visualizing your data
            </div>
            <button onClick={() => setShowCreateModal(true)} className="ui-btn ui-primary ui-btn-lg">
              <Plus size={20} />
              Create Your First Dashboard
            </button>
          </div>
        )}

        {!isLoading && !error && filteredAndSortedDashboards.length === 0 && searchQuery && (
          <div className="ui-empty-state">
            <Search size={64} className="ui-empty-state-icon" />
            <div className="ui-empty-state-title">No dashboards found</div>
            <div className="ui-empty-state-description">
              Try adjusting your search query or create a new dashboard
            </div>
          </div>
        )}

        {!isLoading && !error && filteredAndSortedDashboards.length > 0 && (
          <>
            <div style={{ marginBottom: 'var(--space-4)' }}>
              <span className="ui-text-sm ui-muted">
                Showing {filteredAndSortedDashboards.length} {filteredAndSortedDashboards.length === 1 ? 'dashboard' : 'dashboards'}
              </span>
            </div>

            <div
              className={viewMode === 'grid' ? 'ui-grid auto-fit-300' : 'ui-stack'}
              style={{ gap: viewMode === 'grid' ? 'var(--space-5)' : 'var(--space-3)' }}
            >
              {filteredAndSortedDashboards.map((dashboard) => (
                <DashboardCard
                  key={dashboard.id}
                  dashboard={dashboard}
                  viewMode={viewMode}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onView={handleView}
                  onDuplicate={handleDuplicate}
                />
              ))}
            </div>
          </>
        )}
      </div>

      <CreateDashboardModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={handleDashboardCreated}
      />
    </DemoContainer>
  );
};
