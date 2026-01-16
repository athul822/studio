"use client";

import React, { createContext, useState, useEffect } from "react";
import type { User } from "@/lib/types";

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: () => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

const mockUser: User = {
  id: "1",
  name: "Alex Doe",
  email: "alex.doe@example.com",
  avatarUrl: "https://i.pravatar.cc/150?u=alexdoe",
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("lifesync-user");
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      }
    } catch (error) {
      console.error("Failed to parse user from localStorage", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = () => {
    setLoading(true);
    localStorage.setItem("lifesync-user", JSON.stringify(mockUser));
    setUser(mockUser);
    setLoading(false);
  };

  const logout = () => {
    setLoading(true);
    localStorage.removeItem("lifesync-user");
    setUser(null);
    setLoading(false);
  };

  const value = { user, loading, login, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
