import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, User, LoginResponse, LoginRequest, RegisterRequest, setAuthToken, getAuthToken } from '../services/api';

interface AuthContextType {
  currentUser: User | null;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshCurrentUser: () => Promise<User | null>;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const token = getAuthToken();
      if (token) {
        try {
          const user = await authAPI.getCurrentUser();
          setCurrentUser(user);
          setIsAuthenticated(true);
        } catch (err) {
          console.error('Failed to fetch current user:', err);
          setAuthToken(null); // Clear invalid token
          setCurrentUser(null);
          setIsAuthenticated(false);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);

  const login = async (credentials: LoginRequest) => {
    setLoading(true);
    setError(null);
    try {
      const response: LoginResponse = await authAPI.login(credentials);
      setCurrentUser(response.user);
      setIsAuthenticated(true);
    } catch (err: any) {
      setError(err.message || 'Login failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (data: RegisterRequest) => {
    setLoading(true);
    setError(null);
    try {
      await authAPI.register(data);
      // After successful registration, automatically log in
      await login({ username: data.username, password: data.password });
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setIsAuthenticated(false);
  };

  const refreshCurrentUser = async (): Promise<User | null> => {
    try {
      const user = await authAPI.getCurrentUser();
      setCurrentUser(user);
      setIsAuthenticated(true);
      return user;
    } catch (err) {
      console.error('Failed to refresh current user:', err);
      return null;
    }
  };

  return (
    <AuthContext.Provider value={{ currentUser, login, register, logout, refreshCurrentUser, isAuthenticated, loading, error }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};