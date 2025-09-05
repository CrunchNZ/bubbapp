"use client"

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '../lib/auth-context'
import { useState } from 'react'

export function AppHeader(){
  const { user, claims, signOut } = useAuth()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)

  const NavLink = ({ href, children }: { href: string; children: React.ReactNode }) => (
    <Link
      href={href}
      className={`px-3 py-2 rounded-lg hover:bg-neutral-100 transition-colors ${pathname === href ? 'bg-neutral-100' : ''}`}
    >
      {children}
    </Link>
  )

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-semibold text-lg">Bubblegum</Link>
          <nav className="hidden md:flex items-center gap-1 ml-2">
            <NavLink href="/talent">Talent</NavLink>
            <NavLink href="/family">Family</NavLink>
            <NavLink href="/lightboxes">Lightboxes</NavLink>
            <NavLink href="/approvals">My Approvals</NavLink>
            {(claims?.admin || claims?.agent) && (
              <NavLink href="/admin/approvals">Approvals</NavLink>
            )}
            {claims?.admin && (
              <>
                <NavLink href="/admin/users">Roles</NavLink>
                <NavLink href="/admin/audit">Audit</NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="md:hidden px-3 py-2 text-sm rounded-lg hover:bg-neutral-100"
            onClick={()=> setOpen(o=>!o)}
            aria-expanded={open}
            aria-label="Open menu"
          >
            ☰
          </button>
          {user ? (
            <>
              <span className="hidden sm:inline text-sm text-neutral-600 mr-2">{user.email}</span>
              <button onClick={signOut} className="px-3 py-2 text-sm rounded-lg hover:bg-neutral-100">Sign out</button>
            </>
          ) : (
            <Link href="/login" className="px-3 py-2 text-sm rounded-lg hover:bg-neutral-100">Sign in</Link>
          )}
        </div>
      </div>
      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-neutral-200">
          <nav className="px-4 py-3 flex flex-col gap-1">
            <Link className="px-3 py-2 rounded-lg hover:bg-neutral-100" href="/talent" onClick={()=>setOpen(false)}>Talent</Link>
            <Link className="px-3 py-2 rounded-lg hover:bg-neutral-100" href="/lightboxes" onClick={()=>setOpen(false)}>Lightboxes</Link>
            <Link className="px-3 py-2 rounded-lg hover:bg-neutral-100" href="/family" onClick={()=>setOpen(false)}>Family</Link>
            <Link className="px-3 py-2 rounded-lg hover:bg-neutral-100" href="/approvals" onClick={()=>setOpen(false)}>My Approvals</Link>
            {(claims?.admin || claims?.agent) && (
              <Link className="px-3 py-2 rounded-lg hover:bg-neutral-100" href="/admin/approvals" onClick={()=>setOpen(false)}>Approvals</Link>
            )}
            {claims?.admin && (
              <>
                <Link className="px-3 py-2 rounded-lg hover:bg-neutral-100" href="/admin/users" onClick={()=>setOpen(false)}>Roles</Link>
                <Link className="px-3 py-2 rounded-lg hover:bg-neutral-100" href="/admin/audit" onClick={()=>setOpen(false)}>Audit</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}
