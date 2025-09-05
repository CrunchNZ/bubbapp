'use client'
import { useState } from 'react'
import Link from 'next/link'
import { RequireAuth } from '../../components/auth-guard'
import { useAuth } from '../../lib/auth-context'

const MOCK_LIGHTBOXES = [
  {id:'lb_1', name:'Role A — Teens', count:12, createdAt: '2024-01-15'},
  {id:'lb_2', name:'Role B — Parents', count:8, createdAt: '2024-01-10'},
]

export default function Lightboxes(){
  const { user } = useAuth()
  const [isLoading] = useState(false)
  const [error] = useState<string | null>(null)

  return (
    <RequireAuth>
      <main className="p-6 max-w-6xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold mb-2">Lightboxes</h1>
          <p className="text-neutral-600">
            {user ? `Manage your talent selections, ${user.email}` : 'Create and manage talent lightboxes'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {isLoading ? (
          <div className="grid sm:grid-cols-2 gap-6">
            {Array.from({length: 4}).map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl border p-5">
                <div className="h-5 bg-neutral-200 rounded mb-2"></div>
                <div className="h-4 bg-neutral-200 rounded w-3/4"></div>
              </div>
            ))}
          </div>
        ) : MOCK_LIGHTBOXES.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 bg-neutral-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-neutral-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-neutral-900 mb-1">No lightboxes yet</h3>
            <p className="text-neutral-600">Create your first lightbox to start organizing talent.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-6">
            {MOCK_LIGHTBOXES.map(lb => (
              <Link
                key={lb.id}
                href={`/lightboxes/${lb.id}`}
                className="group rounded-2xl border border-neutral-200 p-5 hover:shadow-sm hover:border-neutral-300 transition-all duration-200"
              >
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-lg font-medium group-hover:text-blue-600 transition-colors">
                    {lb.name}
                  </h3>
                  <svg className="w-5 h-5 text-neutral-400 group-hover:text-neutral-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
                <p className="text-neutral-600 mb-3">{lb.count} talents</p>
                <p className="text-xs text-neutral-400">Created {lb.createdAt}</p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </RequireAuth>
  )
}
