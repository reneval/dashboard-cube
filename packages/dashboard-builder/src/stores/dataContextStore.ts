import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { DataContext, User } from '@dashboard/core';

interface DataContextState {
  // User & context
  user: User | null;
  dataContext: DataContext | null;

  // Actions
  setUser: (user: User) => void;
  setDataContext: (context: DataContext) => void;
  clearContext: () => void;

  // Permission checks
  hasPermission: (resource: string, action: string) => boolean;
  hasAttribute: (attribute: string) => boolean;
}

export const useDataContextStore = create<DataContextState>()(
  devtools((set, get) => ({
    // Initial state
    user: null,
    dataContext: null,

    // Set user
    setUser: (user) => {
      // Generate permissions from user roles
      const permissions = user.roles?.map((role) => ({
        resource: '*',
        actions: ['read', 'create', 'update', 'delete', 'share'],
        conditions: [],
      })) || [
        // Default permissions if no roles
        {
          resource: 'dashboard',
          actions: ['read', 'create', 'update', 'delete', 'share'],
          conditions: [],
        },
      ];

      const dataContext: DataContext = {
        userId: user.id,
        organizationId: user.organizationId,
        teamIds: user.teamIds,
        attributes: user.attributes,
        permissions,
        dataScopes: [
          {
            scope: 'organization',
            value: user.organizationId,
          },
        ],
      };

      set({ user, dataContext });
    },

    // Set data context
    setDataContext: (context) => set({ dataContext: context }),

    // Clear context
    clearContext: () => set({ user: null, dataContext: null }),

    // Check if user has permission
    hasPermission: (resource, action) => {
      const { dataContext } = get();
      if (!dataContext) return false;

      return dataContext.permissions.some(
        (p) => (p.resource === resource || p.resource === '*') && p.actions.includes(action)
      );
    },

    // Check if user has attribute
    hasAttribute: (attribute) => {
      const { dataContext } = get();
      if (!dataContext) return false;

      return !!dataContext.attributes[attribute];
    },
  }))
);
