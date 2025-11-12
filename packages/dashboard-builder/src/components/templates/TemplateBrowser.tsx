import React, { useState, useEffect } from 'react';
import type { DashboardTemplate } from '@dashboard/core';
import { templateService } from '../../services/templateService';
import { useDataContextStore } from '../../stores/dataContextStore';

interface TemplateBrowserProps {
  onSelectTemplate?: (template: DashboardTemplate) => void;
  onClose?: () => void;
}

export const TemplateBrowser: React.FC<TemplateBrowserProps> = ({
  onSelectTemplate,
  onClose,
}) => {
  const [templates, setTemplates] = useState<DashboardTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const { dataContext } = useDataContextStore();

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      await templateService.loadSystemTemplates();
      setTemplates(templateService.getTemplates());
    } catch (error) {
      console.error('Failed to load templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const categories = ['all', ...Array.from(new Set(templates.map((t) => t.category)))];

  const filteredTemplates = templates.filter((template) => {
    const matchesCategory =
      selectedCategory === 'all' || template.category === selectedCategory;
    const matchesSearch =
      template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      template.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const handleUseTemplate = async (template: DashboardTemplate) => {
    if (!dataContext) {
      alert('Please log in to use templates');
      return;
    }

    try {
      const dashboard = await templateService.instantiateTemplate(
        template.id,
        dataContext
      );

      if (onSelectTemplate) {
        onSelectTemplate(template);
      }

      // Navigate to dashboard
      console.log('Created dashboard from template:', dashboard);
    } catch (error) {
      console.error('Failed to instantiate template:', error);
      alert(error instanceof Error ? error.message : 'Failed to create dashboard');
    }
  };

  return (
    <div className="template-browser h-full flex flex-col bg-background">
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-foreground">Dashboard Templates</h1>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded transition-colors"
            >
              ×
            </button>
          )}
        </div>

        <p className="text-muted-foreground mb-4">
          Choose a template to get started quickly with pre-built dashboards
        </p>

        {/* Search */}
        <input
          type="search"
          placeholder="Search templates..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-2 border border-border rounded-lg bg-background"
        />
      </div>

      {/* Categories */}
      <div className="px-6 py-4 border-b border-border">
        <div className="flex gap-2 overflow-x-auto">
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                selectedCategory === category
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted hover:bg-muted/80'
              }`}
            >
              {category.charAt(0).toUpperCase() + category.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <TemplateSkeleton key={i} />
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-4xl mb-4">📋</div>
            <h3 className="text-lg font-medium mb-2">No templates found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search or category filters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                onUse={() => handleUseTemplate(template)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface TemplateCardProps {
  template: DashboardTemplate;
  onUse: () => void;
}

const TemplateCard: React.FC<TemplateCardProps> = ({ template, onUse }) => {
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden hover:shadow-lg transition-shadow">
      {/* Thumbnail */}
      <div className="aspect-video bg-muted flex items-center justify-center">
        {template.thumbnail ? (
          <img
            src={template.thumbnail}
            alt={template.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-4xl">📊</div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-foreground">{template.name}</h3>
          <span className="text-xs px-2 py-1 bg-muted rounded">
            {template.category}
          </span>
        </div>

        <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
          {template.description}
        </p>

        {/* Tags */}
        {template.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {template.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded"
              >
                {tag}
              </span>
            ))}
            {template.tags.length > 3 && (
              <span className="text-xs px-2 py-0.5 text-muted-foreground">
                +{template.tags.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground mb-3">
          <span>{template.widgets.length} widgets</span>
          <span>•</span>
          <span>{template.requiredDataSources.length} data sources</span>
        </div>

        {/* Use Button */}
        <button
          onClick={onUse}
          className="w-full px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
        >
          Use Template
        </button>
      </div>
    </div>
  );
};

const TemplateSkeleton: React.FC = () => {
  return (
    <div className="bg-card border border-border rounded-lg overflow-hidden animate-pulse">
      <div className="aspect-video bg-muted" />
      <div className="p-4 space-y-3">
        <div className="h-5 bg-muted rounded w-3/4" />
        <div className="h-4 bg-muted rounded w-full" />
        <div className="h-4 bg-muted rounded w-2/3" />
        <div className="h-10 bg-muted rounded" />
      </div>
    </div>
  );
};
