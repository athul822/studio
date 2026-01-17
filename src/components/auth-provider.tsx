"use client";

import React, { createContext } from "react";
import type { User } from "@/lib/types";

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// A mock user for development purposes, as login is temporarily disabled.
const mockUser: User = {
    id: 'mock-user-123',
    name: 'Demo User',
    email: 'demo@example.com',
    avatarUrl: 'https://i.pravatar.cc/150?u=mock-user-123'
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const user = mockUser;
  const loading = false;

  const login = async () => {
    console.log("Login is currently disabled.");
  };

  const logout = async () => {
    console.log("Logout is currently disabled.");
  };

  const value = { user, loading, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
