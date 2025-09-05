import './globals.css'
import type { ReactNode } from 'react'
import { AuthProvider } from '../lib/auth-context'
import { AppHeader } from '../components/app-header'
import { Breadcrumbs } from '../components/breadcrumbs'

export const metadata = { title: 'Bubblegum', description: 'Talent PWA' }
export const dynamic = 'force-dynamic'

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
        <AuthProvider>
          <AppHeader />
          <Breadcrumbs />
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
