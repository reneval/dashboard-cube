import type {
  WidgetTemplate,
  CreateWidgetTemplateRequest,
  UpdateWidgetTemplateRequest,
  FetchTemplatesQuery,
  TemplateScope,
} from '../types/widgetTemplate';

/**
 * Get API base URL from environment
 */
const getApiBaseUrl = (): string => {
  // @ts-ignore - Vite env variables
  return import.meta.env?.VITE_API_URL || 'http://localhost:3000';
};

const API_BASE_URL = getApiBaseUrl();

// localStorage keys for caching
const CACHE_KEYS = {
  system: 'widget-templates-system',
  organization: 'widget-templates-organization',
  user: 'widget-templates-user',
};

/**
 * Fetch widget templates from API
 */
export async function fetchTemplates(
  query?: FetchTemplatesQuery
): Promise<WidgetTemplate[]> {
  const params = new URLSearchParams();

  if (query?.scope && query.scope !== 'all') {
    params.append('scope', query.scope);
  }
  if (query?.category) {
    params.append('category', query.category);
  }
  if (query?.search) {
    params.append('search', query.search);
  }
  if (query?.tags) {
    query.tags.forEach((tag) => params.append('tags[]', tag));
  }

  const url = `${API_BASE_URL}/api/widget-templates${
    params.toString() ? `?${params.toString()}` : ''
  }`;

  try {
    const response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch templates: ${response.statusText}`);
    }

    const templates: WidgetTemplate[] = await response.json();

    // Cache templates by scope
    cacheTemplates(templates);

    return templates;
  } catch (error) {
    console.error('[widgetTemplateService] Error fetching templates:', error);

    // Fallback to cached templates on error
    return getCachedTemplates(query?.scope);
  }
}

/**
 * Fetch templates by specific scope (helper method)
 */
export async function fetchTemplatesByScope(
  scope: TemplateScope
): Promise<WidgetTemplate[]> {
  return fetchTemplates({ scope });
}

/**
 * Get a single template by ID
 */
export async function getTemplateById(id: string): Promise<WidgetTemplate | null> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/widget-templates/${id}`, {
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 404) {
        return null;
      }
      throw new Error(`Failed to fetch template: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`[widgetTemplateService] Error fetching template ${id}:`, error);
    return null;
  }
}

/**
 * Create a new widget template
 */
export async function createTemplate(
  request: CreateWidgetTemplateRequest
): Promise<WidgetTemplate> {
  const response = await fetch(`${API_BASE_URL}/api/widget-templates`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create template: ${error}`);
  }

  const template: WidgetTemplate = await response.json();

  // Update cache
  addToCache(template);

  return template;
}

/**
 * Update an existing widget template
 */
export async function updateTemplate(
  id: string,
  updates: UpdateWidgetTemplateRequest
): Promise<WidgetTemplate> {
  const response = await fetch(`${API_BASE_URL}/api/widget-templates/${id}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(updates),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to update template: ${error}`);
  }

  const template: WidgetTemplate = await response.json();

  // Update cache
  updateInCache(template);

  return template;
}

/**
 * Delete a widget template
 */
export async function deleteTemplate(id: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/widget-templates/${id}`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to delete template: ${error}`);
  }

  // Remove from cache
  removeFromCache(id);
}

/**
 * Duplicate a template
 */
export async function duplicateTemplate(
  id: string,
  newName?: string
): Promise<WidgetTemplate> {
  const response = await fetch(`${API_BASE_URL}/api/widget-templates/${id}/duplicate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify({ name: newName }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to duplicate template: ${error}`);
  }

  const template: WidgetTemplate = await response.json();

  // Add to cache
  addToCache(template);

  return template;
}

// ============================================================================
// localStorage Caching Functions
// ============================================================================

/**
 * Cache templates in localStorage by scope
 */
function cacheTemplates(templates: WidgetTemplate[]): void {
  const byScope: Record<TemplateScope, WidgetTemplate[]> = {
    system: [],
    organization: [],
    user: [],
  };

  templates.forEach((template) => {
    byScope[template.scope].push(template);
  });

  Object.entries(byScope).forEach(([scope, scopeTemplates]) => {
    try {
      localStorage.setItem(
        CACHE_KEYS[scope as TemplateScope],
        JSON.stringify(scopeTemplates)
      );
    } catch (error) {
      console.warn(`[widgetTemplateService] Failed to cache ${scope} templates:`, error);
    }
  });
}

/**
 * Get cached templates from localStorage
 */
function getCachedTemplates(scope?: TemplateScope | 'all'): WidgetTemplate[] {
  if (!scope || scope === 'all') {
    // Return all cached templates
    const system = getCachedTemplatesByScope('system');
    const organization = getCachedTemplatesByScope('organization');
    const user = getCachedTemplatesByScope('user');
    return [...system, ...organization, ...user];
  }

  return getCachedTemplatesByScope(scope);
}

/**
 * Get cached templates by specific scope
 */
function getCachedTemplatesByScope(scope: TemplateScope): WidgetTemplate[] {
  try {
    const cached = localStorage.getItem(CACHE_KEYS[scope]);
    if (cached) {
      return JSON.parse(cached);
    }
  } catch (error) {
    console.warn(`[widgetTemplateService] Failed to read cached ${scope} templates:`, error);
  }
  return [];
}

/**
 * Add a template to cache
 */
function addToCache(template: WidgetTemplate): void {
  const cached = getCachedTemplatesByScope(template.scope);
  const updated = [...cached, template];
  try {
    localStorage.setItem(CACHE_KEYS[template.scope], JSON.stringify(updated));
  } catch (error) {
    console.warn('[widgetTemplateService] Failed to add template to cache:', error);
  }
}

/**
 * Update a template in cache
 */
function updateInCache(template: WidgetTemplate): void {
  const cached = getCachedTemplatesByScope(template.scope);
  const updated = cached.map((t) => (t.id === template.id ? template : t));
  try {
    localStorage.setItem(CACHE_KEYS[template.scope], JSON.stringify(updated));
  } catch (error) {
    console.warn('[widgetTemplateService] Failed to update template in cache:', error);
  }
}

/**
 * Remove a template from cache
 */
function removeFromCache(id: string): void {
  // Try to find and remove from all scopes
  (['system', 'organization', 'user'] as TemplateScope[]).forEach((scope) => {
    const cached = getCachedTemplatesByScope(scope);
    const updated = cached.filter((t) => t.id !== id);
    if (updated.length !== cached.length) {
      // Template was found and removed
      try {
        localStorage.setItem(CACHE_KEYS[scope], JSON.stringify(updated));
      } catch (error) {
        console.warn('[widgetTemplateService] Failed to remove template from cache:', error);
      }
    }
  });
}

/**
 * Clear all cached templates
 */
export function clearTemplateCache(): void {
  Object.values(CACHE_KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn('[widgetTemplateService] Failed to clear template cache:', error);
    }
  });
}
