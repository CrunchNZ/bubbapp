'use client'

import { createContext, useContext, useEffect, useState, ReactNode } from 'react'
import { User, onAuthStateChanged } from 'firebase/auth'
import { auth } from './firebase'
import { Claims } from '../../../packages/lib/src/rbac'

type AuthState = {
  user: User | null
  claims: Claims | null
  loading: boolean
  error: string | null
}

type AuthContextType = AuthState & {
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<AuthState>({
    user: null,
    claims: null,
    loading: true,
    error: null,
  })

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (user: User | null) => {
        try {
          if (user) {
            // Get custom claims from the ID token
            const idTokenResult = await user.getIdTokenResult(true)
            const claims = idTokenResult.claims as Claims

            setState({
              user,
              claims,
              loading: false,
              error: null,
            })
          } else {
            setState({
              user: null,
              claims: null,
              loading: false,
              error: null,
            })
          }
        } catch (error) {
          console.error('Error getting user claims:', error)
          setState({
            user: null,
            claims: null,
            loading: false,
            error: 'Failed to authenticate user',
          })
        }
      },
      (error: Error) => {
        console.error('Auth state change error:', error)
        setState({
          user: null,
          claims: null,
          loading: false,
          error: 'Authentication error',
        })
      }
    )

    return unsubscribe
  }, [])

  const signOut = async () => {
    try {
      await auth.signOut()
    } catch (error) {
      console.error('Error signing out:', error)
      setState(prev => ({ ...prev, error: 'Failed to sign out' }))
    }
  }

  const value: AuthContextType = {
    ...state,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
