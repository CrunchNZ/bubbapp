"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const LABELS: Record<string,string> = {
  talent: 'Talent',
  lightboxes: 'Lightboxes',
  admin: 'Admin',
  users: 'Users',
  approvals: 'Approvals',
  login: 'Sign in',
}

export function Breadcrumbs(){
  const pathname = usePathname()
  const parts = pathname.split('/').filter(Boolean)

  if (parts.length === 0) return null

  const items = parts.map((p, idx)=>{
    const href = '/' + parts.slice(0, idx+1).join('/')
    const isId = p.match(/^[a-z0-9_-]{6,}$/i)
    const label = LABELS[p] || (isId ? 'Detail' : p.charAt(0).toUpperCase()+p.slice(1))
    return { href, label }
  })

  return (
    <nav className="max-w-7xl mx-auto px-4 sm:px-6 py-2 text-sm text-neutral-600">
      <ol className="flex items-center gap-1 flex-wrap">
        <li>
          <Link href="/" className="hover:underline">Home</Link>
        </li>
        {items.map((it, i)=> (
          <li key={it.href} className="flex items-center gap-1">
            <span>/</span>
            {i === items.length-1 ? (
              <span className="text-neutral-900">{it.label}</span>
            ) : (
              <Link href={it.href} className="hover:underline">{it.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

