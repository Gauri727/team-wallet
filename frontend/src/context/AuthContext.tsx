import {
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import api from "../services/api";

interface User {
  userId: string;
  businessId: string;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  signup: (
    businessName: string,
    email: string,
    password: string
  ) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem("token")
  );

  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  async function login(email: string, password: string) {
    const response = await api.post("/login", { email, password });

    const newToken = response.data.token;

    const newUser = {
      userId: response.data.userId,
      businessId: response.data.businessId,
    };

    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(newUser));

    setToken(newToken);
    setUser(newUser);
  }

  async function signup(
    businessName: string,
    email: string,
    password: string
  ) {
    const response = await api.post("/signup", {
      businessName,
      email,
      password,
    });

    const newToken = response.data.token;

    const newUser = {
      userId: response.data.userId,
      businessId: response.data.businessId,
    };

    localStorage.setItem("token", newToken);
    localStorage.setItem("user", JSON.stringify(newUser));

    setToken(newToken);
    setUser(newUser);
  }

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ token, user, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}