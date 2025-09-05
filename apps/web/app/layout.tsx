import './globals.css'
import type { ReactNode } from 'react'
import { AuthProvider } from '../lib/auth-context'

export const metadata = { title: 'Bubblegum', description: 'Talent PWA' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-neutral-50 text-neutral-900 antialiased">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
