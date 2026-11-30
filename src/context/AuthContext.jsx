import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AUTH_KEY = 'barberia_auth';

/**
 * AuthContext — gestiona la sesión JWT del usuario.
 *
 * Almacena en localStorage:
 *   { token, id, correo, nombre, rol }
 *
 * Provee:
 *   user    → objeto con datos del usuario autenticado (null si no hay sesión)
 *   token   → JWT string (null si no hay sesión)
 *   login   → función para iniciar sesión
 *   logout  → función para cerrar sesión
 *   isAdmin → booleano, true si rol === 'ADMIN'
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  // Cargar sesión desde localStorage al montar
  useEffect(() => {
    try {
      const stored = localStorage.getItem(AUTH_KEY);
      if (stored) {
        const data = JSON.parse(stored);
        setUser(data);
        setToken(data.token);
      }
    } catch {
      localStorage.removeItem(AUTH_KEY);
    }
  }, []);

  /** Guarda los datos de sesión devueltos por el backend */
  const login = useCallback((authData) => {
    localStorage.setItem(AUTH_KEY, JSON.stringify(authData));
    setUser(authData);
    setToken(authData.token);
  }, []);

  /** Elimina la sesión */
  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    setUser(null);
    setToken(null);
  }, []);

  const isAdmin = user?.rol === 'ADMIN';

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Hook para acceder al contexto de autenticación desde cualquier componente */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  }
  return context;
}

export default AuthContext;
