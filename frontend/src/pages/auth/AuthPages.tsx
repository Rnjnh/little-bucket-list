import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Sparkles } from 'lucide-react'
import { api, extractErrorMessage } from '../../api/client'
import { BrandLogo } from '../../components/BrandLogo'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean().optional(),
})

const registerSchema = z.object({
  display_name: z.string().min(2, 'Enter your name'),
  username: z.string().min(3, 'Username must be at least 3 characters').regex(/^[a-zA-Z0-9_]+$/, 'Letters, numbers, and underscores only'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

export const LoginPage: React.FC = () => {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { remember: true },
  })

  const onSubmit = async (data: z.infer<typeof loginSchema>) => {
    setLoading(true)
    setServerError('')
    try {
      const user = await login(data.email, data.password, data.remember ?? true)
      showToast(`Welcome back, ${user.profile?.display_name || user.username}!`, 'success')
      navigate(user.role === 'admin' ? '/admin' : '/app')
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Invalid email or password.'))
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    try {
      await api.post('/auth/google/')
    } catch (err) {
      showToast(extractErrorMessage(err, 'Google login is not configured.'), 'info')
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex flex-col justify-center items-center p-4">
      <Link to="/" className="mb-6">
        <BrandLogo />
      </Link>
      <div className="luxury-card w-full max-w-md p-8">
        <h1 className="font-display text-2xl font-bold text-center">Welcome back</h1>
        <p className="text-xs text-[#6E6875] text-center mt-1">Sign in to your Little Bucket List</p>

        {serverError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-6">
          <div>
            <label className="block text-xs font-medium mb-1">Email</label>
            <input
              type="email"
              {...register('email')}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[#FFF9F2]/60 text-sm"
            />
            {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Password</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                {...register('password')}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-black/10 bg-[#FFF9F2]/60 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6875]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-rose-500 mt-1">{errors.password.message}</p>}
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" {...register('remember')} className="rounded" />
              <span>Remember me</span>
            </label>
            <Link to="/forgot-password" className="text-[#9B4D6A] hover:underline">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#35313A] text-[#FFF9F2] text-sm font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-2.5 rounded-full border border-black/10 text-xs font-medium hover:bg-black/5 cursor-pointer"
          >
            Continue with Google
          </button>

          <button
            type="button"
            onClick={() => {
              setValue('email', 'dreamer@littlebucketlist.app')
              setValue('password', 'Dreamer123!')
            }}
            className="w-full py-2 rounded-full bg-[#F6DCE5]/60 text-xs font-medium text-[#35313A] hover:bg-[#F6DCE5] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> Fill Demo Account (dreamer@littlebucketlist.app)
          </button>
        </div>

        <p className="text-xs text-center text-[#6E6875] mt-6">
          New here?{' '}
          <Link to="/register" className="font-semibold text-[#35313A] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  )
}

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [showPw, setShowPw] = useState(false)
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
  })

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    setLoading(true)
    setServerError('')
    try {
      await registerUser(data)
      showToast('Welcome to Little Bucket List! ✨', 'success')
      navigate('/app')
    } catch (err) {
      setServerError(extractErrorMessage(err, 'Could not create account.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex flex-col justify-center items-center p-4">
      <Link to="/" className="mb-6">
        <BrandLogo />
      </Link>
      <div className="luxury-card w-full max-w-md p-8">
        <h1 className="font-display text-2xl font-bold text-center">Start your little space</h1>
        <p className="text-xs text-[#6E6875] text-center mt-1">Dream a little. Do a little. Remember it forever.</p>

        {serverError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-6">
          <div>
            <label className="block text-xs font-medium mb-1">Your Name</label>
            <input
              {...register('display_name')}
              placeholder="Clara"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[#FFF9F2]/60 text-sm"
            />
            {errors.display_name && <p className="text-xs text-rose-500 mt-1">{errors.display_name.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input
              {...register('username')}
              placeholder="clara_dreams"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[#FFF9F2]/60 text-sm"
            />
            {errors.username && <p className="text-xs text-rose-500 mt-1">{errors.username.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Email</label>
            <input
              type="email"
              {...register('email')}
              placeholder="clara@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[#FFF9F2]/60 text-sm"
            />
            {errors.email && <p className="text-xs text-rose-500 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Password</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                {...register('password')}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-black/10 bg-[#FFF9F2]/60 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6E6875]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-rose-500 mt-1">{errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#35313A] text-[#FFF9F2] text-sm font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Creating account...' : 'Create My Bucket List'}
          </button>
        </form>

        <p className="text-xs text-center text-[#6E6875] mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#35313A] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}

export const ForgotPasswordPage: React.FC = () => {
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.post('/auth/forgot-password/', { email })
      setSent(true)
      showToast('Check your email for reset instructions.', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex flex-col justify-center items-center p-4">
      <Link to="/" className="mb-6">
        <BrandLogo />
      </Link>
      <div className="luxury-card w-full max-w-md p-8">
        <h1 className="font-display text-2xl font-bold">Reset your password</h1>
        <p className="text-xs text-[#6E6875] mt-1">Enter your email and we’ll send a reset link.</p>
        {sent ? (
          <div className="mt-5 p-4 rounded-xl bg-[#DCE9DC]/60 text-sm">
            If an account exists for <strong>{email}</strong>, a password reset link has been sent.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 mt-5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-full bg-[#35313A] text-white text-sm font-medium cursor-pointer">
              Send Reset Link
            </button>
          </form>
        )}
        <Link to="/login" className="block text-center text-xs text-[#6E6875] mt-5 hover:underline">
          Back to login
        </Link>
      </div>
    </div>
  )
}

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const token = searchParams.get('token') || ''
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.post('/auth/reset-password/', { token, new_password: password })
      showToast('Password reset! Please log in.', 'success')
      navigate('/login')
    } catch (err) {
      showToast(extractErrorMessage(err, 'Invalid or expired reset link.'), 'error')
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex flex-col justify-center items-center p-4">
      <Link to="/" className="mb-6">
        <BrandLogo />
      </Link>
      <div className="luxury-card w-full max-w-md p-8">
        <h1 className="font-display text-2xl font-bold">Choose a new password</h1>
        <form onSubmit={handleSubmit} className="space-y-4 mt-5">
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 chars)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
          />
          <button type="submit" className="w-full py-3 rounded-full bg-[#35313A] text-white text-sm font-medium cursor-pointer">
            Update Password
          </button>
        </form>
      </div>
    </div>
  )
}

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [statusMsg, setStatusMsg] = useState('Verifying your email...')

  useEffect(() => {
    if (!token) {
      setStatusMsg('Missing verification token.')
      return
    }
    api
      .post('/auth/verify-email/', { token })
      .then(() => setStatusMsg('Your email is now verified! ✨'))
      .catch(() => setStatusMsg('This verification link is invalid or expired.'))
  }, [token])

  return (
    <div className="min-h-screen bg-[#FFF9F2] flex flex-col justify-center items-center p-4">
      <BrandLogo />
      <div className="luxury-card max-w-md w-full p-8 mt-6 text-center">
        <h1 className="font-display text-2xl font-bold">Email Verification</h1>
        <p className="text-sm text-[#6E6875] mt-3">{statusMsg}</p>
        <Link to="/app" className="inline-block mt-6 px-6 py-2.5 rounded-full bg-[#35313A] text-white text-sm font-medium">
          Go to Dashboard
        </Link>
      </div>
    </div>
  )
}
