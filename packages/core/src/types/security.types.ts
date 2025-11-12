// Security and Access Control Types

export interface DataContext {
  userId: string;
  organizationId: string;
  teamIds: string[];
  attributes: Record<string, any>;
  permissions: Permission[];
  dataScopes: DataScope[];
}

export interface Permission {
  resource: string;
  actions: string[];
  conditions?: Record<string, any>;
}

export interface DataScope {
  field: string;
  operator: string;
  value: any;
}

export interface SecurityContext {
  userId: string;
  organizationId: string;
  teamIds: string[];
  roles: string[];
  attributes: Record<string, any>;
  expiresAt?: Date;
}

export interface ABACPolicy {
  id: string;
  subject: string;
  resource: string;
  action: string;
  conditions: string;
  effect: 'allow' | 'deny';
  priority: number;
}

export interface AccessCheckResult {
  allowed: boolean;
  reason?: string;
  maskedFields?: string[];
  rowFilters?: string[];
}

export interface AuthToken {
  token: string;
  type: 'bearer' | 'embed';
  expiresAt: Date;
  scopes: string[];
}

export interface EmbedToken {
  dashboardId: string;
  filters?: Record<string, any>;
  theme?: 'light' | 'dark' | 'auto';
  allowedOrigin: string;
  expiresAt: Date;
}

export interface User {
  id: string;
  email: string;
  name: string;
  organizationId: string;
  teamIds: string[];
  roles: string[];
  attributes: Record<string, any>;
  createdAt: Date;
  lastLoginAt?: Date;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  settings: OrganizationSettings;
  createdAt: Date;
  updatedAt: Date;
}

export interface OrganizationSettings {
  dataRetentionDays: number;
  allowEmbedding: boolean;
  requireMFA: boolean;
  customDomain?: string;
}

export interface Team {
  id: string;
  name: string;
  organizationId: string;
  members: string[];
  permissions: Permission[];
  createdAt: Date;
}
