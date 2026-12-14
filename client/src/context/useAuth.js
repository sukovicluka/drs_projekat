import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// Pristup prijavljenom korisniku i funkcijama za prijavu/odjavu iz bilo koje komponente
export function useAuth() {
  return useContext(AuthContext)
}
