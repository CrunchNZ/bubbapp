'use client'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useAuth } from '../lib/auth-context'

export default function Home() {
  const { user, claims, loading, signOut } = useAuth()

  if (loading) {
    return (
      <main className="grid place-items-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </main>
    )
  }

  return (
    <main className="grid place-items-center h-[80vh] text-center p-6">
      <motion.div
        initial={{opacity:0, y:10}}
        animate={{opacity:1, y:0}}
        transition={{duration:.3}}
        className="space-y-6"
      >
        <h1 className="text-4xl font-semibold">Bubblegum</h1>
        <p className="text-neutral-600 max-w-md mx-auto">
          Manage talent, build lightboxes, run auditions, bookings, and billing—fast.
        </p>

        {user ? (
          <div className="space-y-4">
            <p className="text-sm text-neutral-600">
              Welcome back, {user.email}
            </p>
            <div className="space-y-3">
              <div className="space-x-3">
                <Link
                  href="/talent"
                  className="inline-flex rounded-2xl px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 transition-colors"
                >
                  View Talent
                </Link>
                <Link
                  href="/talent/create"
                  className="inline-flex rounded-2xl px-4 py-2 bg-green-600 text-white hover:bg-green-700 transition-colors"
                >
                  Create Talent
                </Link>
                <Link
                  href="/lightboxes"
                  className="inline-flex rounded-2xl px-4 py-2 border border-neutral-300 hover:bg-neutral-100 transition-colors"
                >
                  Lightboxes
                </Link>
                {claims?.admin && (
                  <Link
                    href="/admin/users"
                    className="inline-flex rounded-2xl px-4 py-2 border border-neutral-300 hover:bg-neutral-100 transition-colors"
                  >
                    Admin · Roles
                  </Link>
                )}
              </div>
              <button
                onClick={signOut}
                className="text-sm text-neutral-600 hover:text-neutral-800 underline"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="space-x-3">
            <Link
              href="/login"
              className="inline-flex rounded-2xl px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/talent"
              className="inline-flex rounded-2xl px-4 py-2 border border-neutral-300 hover:bg-neutral-100 transition-colors"
            >
              Browse Talent
            </Link>
          </div>
        )}
      </motion.div>
    </main>
  )
}
