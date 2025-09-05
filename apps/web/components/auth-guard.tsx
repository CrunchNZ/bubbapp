'use client'

import { ReactNode } from 'react'
import { useAuth } from '../lib/auth-context'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import Link from 'next/link'

type AuthGuardProps = {
  children: ReactNode
  requireAuth?: boolean
  allowedRoles?: string[]
  fallback?: ReactNode
}

export function AuthGuard({
  children,
  requireAuth = true,
  allowedRoles = [],
  fallback,
}: AuthGuardProps) {
  const { user, claims, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading) {
      if (requireAuth && !user) {
        router.push('/login')
      } else if (user && allowedRoles.length > 0) {
        const hasRequiredRole = allowedRoles.some(role => claims?.[role])
        if (!hasRequiredRole) {
          router.push('/unauthorized')
        }
      }
    }
  }, [user, claims, loading, requireAuth, allowedRoles, router])

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  // Show unauthorized state
  if (requireAuth && !user) {
    return fallback || (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-semibold">Sign in required</h1>
          <p className="text-neutral-600">
            You need to sign in to access this page.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Sign in
          </Link>
        </div>
      </div>
    )
  }

  // Check role-based access
  if (user && allowedRoles.length > 0) {
    const hasRequiredRole = allowedRoles.some(role => claims?.[role])
    if (!hasRequiredRole) {
      return fallback || (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="text-center space-y-4">
            <h1 className="text-2xl font-semibold">Access denied</h1>
            <p className="text-neutral-600">
              You don't have permission to access this page.
            </p>
            <Link
              href="/"
              className="inline-flex items-center px-4 py-2 bg-neutral-600 text-white rounded-lg hover:bg-neutral-700 transition-colors"
            >
              Go home
            </Link>
          </div>
        </div>
      )
    }
  }

  return <>{children}</>
}

// Convenience components for common use cases
export function RequireAuth({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <AuthGuard requireAuth={true} fallback={fallback}>
      {children}
    </AuthGuard>
  )
}

export function RequireAdmin({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <AuthGuard requireAuth={true} allowedRoles={['admin']} fallback={fallback}>
      {children}
    </AuthGuard>
  )
}

export function RequireAgent({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <AuthGuard requireAuth={true} allowedRoles={['admin', 'agent']} fallback={fallback}>
      {children}
    </AuthGuard>
  )
}
