'use client'
import Link from 'next/link'

export default function UnauthorizedPage(){
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <h1 className="text-2xl font-semibold">Access denied</h1>
        <p className="text-neutral-600">You don’t have permission to view this page.</p>
        <Link href="/" className="inline-flex items-center px-4 py-2 bg-neutral-800 text-white rounded-lg hover:bg-neutral-900">
          Go home
        </Link>
      </div>
    </main>
  )
}

