import { createContext, useContext, useState } from 'react';
import api, {
  AUTH_CUSTOMER_KEY,
  AUTH_TOKEN_KEY,
  getApiErrorMessage,
} from '../services/api';

const AuthContext = createContext(null);

function readStoredAuth() {
  try {
    const storedToken = localStorage.getItem(AUTH_TOKEN_KEY);
    const storedCustomer = localStorage.getItem(AUTH_CUSTOMER_KEY);

    if (!storedToken || !storedCustomer) {
      return { token: null, customer: null, role: null };
    }

    const parsedCustomer = JSON.parse(storedCustomer);
    if (!parsedCustomer || typeof parsedCustomer !== 'object') {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(AUTH_CUSTOMER_KEY);
      return { token: null, customer: null, role: null };
    }

    return {
      token: storedToken,
      customer: parsedCustomer,
      role: parsedCustomer.role || null,
    };
  } catch {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_CUSTOMER_KEY);
    return { token: null, customer: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const initialAuth = readStoredAuth();
  const [customer, setCustomer] = useState(initialAuth.customer);
  const [token, setToken] = useState(initialAuth.token);
  const [role, setRole] = useState(initialAuth.role);

  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token: authToken, customer: loggedInCustomer } = response.data;
      const userRole = loggedInCustomer?.role || 'customer';

      localStorage.setItem(AUTH_TOKEN_KEY, authToken);
      localStorage.setItem(AUTH_CUSTOMER_KEY, JSON.stringify(loggedInCustomer));

      setToken(authToken);
      setCustomer(loggedInCustomer);
      setRole(userRole);

      return response.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Unable to sign in. Please try again.'));
    }
  };

  const register = async ({ name, email, password, phone }) => {
    try {
      const payload = { name, email, password };
      if (phone && phone.trim()) {
        payload.phone = phone.trim();
      }
      const response = await api.post('/auth/register', payload);
      return response.data;
    } catch (error) {
      throw new Error(getApiErrorMessage(error, 'Unable to register. Please try again.'));
    }
  };

  const logout = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_CUSTOMER_KEY);
    setCustomer(null);
    setToken(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ customer, token, role, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
