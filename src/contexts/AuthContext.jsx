import { createContext, useContext, useState, useCallback } from 'react'

const AuthContext = createContext(null)

const STORAGE_KEY = 'sawtcoop_auth'

function loadStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : { token: null, user: null }
  } catch {
    return { token: null, user: null }
  }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(loadStored)

  const saveState = (next) => {
    setState(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const login = useCallback(async (email, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Erreur de connexion.')
    saveState({ token: data.token, user: data.user })
    return data.user
  }, [])

  const registerCoop = useCallback(async (fields) => {
    const res = await fetch('/api/auth/register/coop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la création du compte.')
    saveState({ token: data.token, user: data.user })
    return data.user
  }, [])

  const registerClient = useCallback(async (fields) => {
    const res = await fetch('/api/auth/register/client', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Erreur lors de la création du compte.')
    saveState({ token: data.token, user: data.user })
    return data.user
  }, [])

  const logout = useCallback(() => {
    saveState({ token: null, user: null })
  }, [])

  return (
    <AuthContext.Provider value={{
      user: state.user,
      token: state.token,
      isAuthenticated: Boolean(state.token),
      login,
      registerCoop,
      registerClient,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
