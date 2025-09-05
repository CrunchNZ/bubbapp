'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink } from 'firebase/auth'
import { auth } from '../../lib/firebase'
import Link from 'next/link'

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
})

type LoginForm = z.infer<typeof loginSchema>

export default function LoginPage() {
  const [isLoading, setIsLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    getValues,
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true)
    setError(null)

    try {
      const actionCodeSettings = {
        url: `${window.location.origin}/login?mode=signIn`,
        handleCodeInApp: true,
      }

      await sendSignInLinkToEmail(auth, data.email, actionCodeSettings)
      localStorage.setItem('emailForSignIn', data.email)
      setEmailSent(true)
    } catch (error) {
      console.error('Error sending sign-in link:', error)
      setError('Failed to send sign-in link. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  // Handle email link sign-in
  const handleEmailLinkSignIn = async () => {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      const email = localStorage.getItem('emailForSignIn')

      if (!email) {
        setError('Email not found. Please sign in again.')
        return
      }

      try {
        setIsLoading(true)
        await signInWithEmailLink(auth, email, window.location.href)
        localStorage.removeItem('emailForSignIn')
        // Redirect will happen via auth state change
      } catch (error) {
        console.error('Error signing in with email link:', error)
        setError('Failed to sign in. Please try again.')
        setIsLoading(false)
      }
    }
  }

  // Check for email link on component mount
  // When redirected back via email link, completes sign-in
  useEffect(() => {
    if (typeof window !== 'undefined') {
      handleEmailLinkSignIn()
    }
  }, [])

  if (emailSent) {
    return (
      <main className="grid place-items-center min-h-screen p-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="max-w-md w-full space-y-6 text-center"
        >
          <div className="w-16 h-16 mx-auto bg-green-100 rounded-full flex items-center justify-center">
            <svg
              className="w-8 h-8 text-green-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 13l4 4L19 7"
              />
            </svg>
          </div>

          <div>
            <h1 className="text-2xl font-semibold mb-2">Check your email</h1>
            <p className="text-neutral-600 mb-4">
              We've sent a sign-in link to <strong>{getValues('email')}</strong>
            </p>
            <p className="text-sm text-neutral-500">
              Click the link in your email to complete sign-in.
            </p>
          </div>

          <button
            onClick={() => setEmailSent(false)}
            className="text-sm text-blue-600 hover:text-blue-800 underline"
          >
            Try a different email
          </button>
        </motion.div>
      </main>
    )
  }

  return (
    <main className="grid place-items-center min-h-screen p-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="max-w-md w-full space-y-6"
      >
        <div className="text-center">
          <h1 className="text-3xl font-semibold mb-2">Welcome to Bubblegum</h1>
          <p className="text-neutral-600">
            Sign in with your email to get started
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-neutral-700 mb-1"
            >
              Email address
            </label>
            <input
              {...register('email')}
              id="email"
              type="email"
              autoComplete="email"
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-colors"
              placeholder="your@email.com"
              disabled={isLoading}
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          {error && (
            <div
              className="p-3 bg-red-50 border border-red-200 rounded-lg"
              role="alert"
            >
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? 'Sending link...' : 'Send sign-in link'}
          </button>
        </form>

        <div className="text-center">
          <Link
            href="/"
            className="text-sm text-neutral-600 hover:text-neutral-800 underline"
          >
            Back to home
          </Link>
        </div>
      </motion.div>
    </main>
  )
}
