import { createContext, ReactNode, useCallback, useContext, useState } from "react";

interface AuthState {
  apiUrl: string;
  adminToken: string;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  login: (apiUrl: string, adminToken: string) => void;
  logout: () => void;
}

const STORAGE_KEY_URL = "auditShield.apiUrl";
const STORAGE_KEY_TOKEN = "auditShield.adminToken";

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function readInitialState(): AuthState {
  return {
    apiUrl: localStorage.getItem(STORAGE_KEY_URL) ?? "",
    adminToken: localStorage.getItem(STORAGE_KEY_TOKEN) ?? "",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(readInitialState);

  const login = useCallback((apiUrl: string, adminToken: string) => {
    localStorage.setItem(STORAGE_KEY_URL, apiUrl);
    localStorage.setItem(STORAGE_KEY_TOKEN, adminToken);
    setState({ apiUrl, adminToken });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY_URL);
    localStorage.removeItem(STORAGE_KEY_TOKEN);
    setState({ apiUrl: "", adminToken: "" });
  }, []);

  const value: AuthContextValue = {
    ...state,
    isAuthenticated: Boolean(state.apiUrl && state.adminToken),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé à l'intérieur de <AuthProvider>.");
  return ctx;
}
