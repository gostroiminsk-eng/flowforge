import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  roles: string[];
  permissions: string[];
  setAuth: (user: User, token: string) => void;
  setRoles: (roles: string[]) => void;
  setPermissions: (permissions: string[]) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  hasRole: (role: string) => boolean;
  hasPermission: (resource: string, action: string) => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      roles: [],
      permissions: [],

      setAuth: (user, token) => set({ user, token }),
      setRoles: (roles) => set({ roles }),
      setPermissions: (permissions) => set({ permissions }),
      logout: () => set({ user: null, token: null, roles: [], permissions: [] }),
      isAuthenticated: () => !!get().token,
      hasRole: (role) => get().roles.includes(role),
      hasPermission: (resource, action) => {
        const { roles, permissions } = get();
        if (roles.includes('admin')) return true;
        return permissions.includes(`${resource}:${action}`);
      },
      isAdmin: () => get().roles.includes('admin')
    }),
    { name: 'flowforge-auth' }
  )
);
