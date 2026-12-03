import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  Dice5,
  Plus,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { DreamFormModal } from '../components/DreamFormModal'
import { ProgressRing } from '../components/ProgressRing'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { BucketList, BucketListItem, Category } from '../types'

interface DashboardData {
  total_dreams: number
  completed_dreams: number
  in_progress_dreams: number
  pending_dreams: number
  completion_percentage: number
  memories_count: number
  travel_plans_count: number
  achievements_unlocked: number
  monthly_progress: Array<{ month: string; added: number; completed: number }>
  recently_added: BucketListItem[]
  upcoming_goals: BucketListItem[]
  favourite_categories: Array<{ category__id: number; category__name: string; category__colour: string; count: number }>
  daily_quote: { quote: string; author: string }
  annual_review: { year: number; completed_count: number; items: BucketListItem[] }
}

const daysUntil = (dateStr: string | null) => {
  if (!dateStr) return null
  const diff = Math.ceil((new Date(dateStr).getTime() - new Date().setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24))
  return diff
}

export const DashboardOverviewPage: React.FC = () => {
  const { user, setUser } = useAuth()
  const { showToast, celebrate } = useToast()
  const [stats, setStats] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [bucketLists, setBucketLists] = useState<BucketList[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [randomDream, setRandomDream] = useState<BucketListItem | null>(null)
  const [showOnboarding, setShowOnboarding] = useState(false)

  const fetchDashboard = async () => {
    try {
      const [dashRes, listsRes, catsRes] = await Promise.all([
        api.get<DashboardData>('/bucketlists/dashboard/'),
        api.get<BucketList[]>('/bucketlists/lists/'),
        api.get<Category[]>('/bucketlists/categories/'),
      ])
      setStats(dashRes.data)
      setBucketLists(listsRes.data)
      setCategories(catsRes.data)
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load dashboard.'), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
  }, [])

  useEffect(() => {
    if (user && user.preferences && !user.preferences.onboarding_completed) {
      setShowOnboarding(true)
    }
  }, [user])

  const handleRandomPicker = async () => {
    try {
      const res = await api.get<BucketListItem>('/bucketlists/items/random_pending/')
      setRandomDream(res.data)
    } catch {
      showToast('Add a pending dream first to use the Random Dream Picker!', 'info')
    }
  }

  const completeOnboarding = async () => {
    setShowOnboarding(false)
    try {
      const res = await api.patch('/auth/me/', { preferences: { onboarding_completed: true } })
      setUser(res.data)
    } catch {
      // ignore
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-28 rounded-3xl bg-black/5" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-black/5" />
          ))}
        </div>
      </div>
    )
  }

  const dreamOfMonth =
    stats?.recently_added.find((i) => i.id === user?.profile?.dream_of_the_month) ||
    stats?.upcoming_goals[0] ||
    null

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#F6DCE5]/70 via-[#FFF9F2] to-[#E9E2F7]/70 p-6 sm:p-8 border border-[var(--border-soft)] flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white shadow-xs flex items-center justify-center text-xl font-display font-bold text-[#35313A] overflow-hidden shrink-0">
            {user?.profile?.avatar_display ? (
              <img src={user.profile.avatar_display} alt="" className="w-full h-full object-cover" />
            ) : (
              (user?.profile?.display_name || user?.username || 'D')[0].toUpperCase()
            )}
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#35313A]">
              Welcome back, {user?.profile?.display_name || user?.username} ✨
            </h1>
            {stats?.daily_quote && (
              <p className="text-xs sm:text-sm text-[#6E6875] mt-1 italic">
                “{stats.daily_quote.quote}” — {stats.daily_quote.author}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleRandomPicker}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white text-[#35313A] text-xs font-medium border border-black/10 hover:bg-[#E9E2F7]/50 transition cursor-pointer"
          >
            <Dice5 className="w-4 h-4 text-[#7B679E]" />
            Pick Random Dream
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#35313A] text-[#FFF9F2] text-xs font-medium hover:opacity-90 transition cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Quick Add Dream
          </button>
        </div>
      </div>

      {/* Random Dream Picker Spotlight */}
      {randomDream && (
        <div className="luxury-card p-5 bg-[#E9E2F7]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E9E2F7] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-[#6D5690]" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#6D5690]">
                Random Dream Suggestion
              </span>
              <h3 className="font-display text-lg font-semibold">{randomDream.title}</h3>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/app/bucket-list"
              className="px-4 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium"
            >
              View in List
            </Link>
            <button onClick={() => setRandomDream(null)} className="px-3 py-2 text-xs text-[var(--text-muted)]">
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="luxury-card p-5">
          <span className="text-xs text-[var(--text-muted)]">Total Dreams</span>
          <p className="font-display text-3xl font-bold mt-2">{stats?.total_dreams ?? 0}</p>
          <span className="text-[11px] text-[#9B5B78] inline-flex items-center gap-1 mt-1">
            <Star className="w-3 h-3" /> In your lists
          </span>
        </div>
        <div className="luxury-card p-5">
          <span className="text-xs text-[var(--text-muted)]">Completed</span>
          <p className="font-display text-3xl font-bold mt-2 text-emerald-700">{stats?.completed_dreams ?? 0}</p>
          <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1 mt-1">
            <CheckCircle2 className="w-3 h-3" /> Memories made
          </span>
        </div>
        <div className="luxury-card p-5">
          <span className="text-xs text-[var(--text-muted)]">In Progress</span>
          <p className="font-display text-3xl font-bold mt-2 text-[#7B679E]">{stats?.in_progress_dreams ?? 0}</p>
          <span className="text-[11px] text-[#7B679E] inline-flex items-center gap-1 mt-1">
            <TrendingUp className="w-3 h-3" /> Active now
          </span>
        </div>
        <div className="luxury-card p-5">
          <span className="text-xs text-[var(--text-muted)]">Pending</span>
          <p className="font-display text-3xl font-bold mt-2">{stats?.pending_dreams ?? 0}</p>
          <span className="text-[11px] text-[var(--text-muted)] inline-flex items-center gap-1 mt-1">
            <Clock className="w-3 h-3" /> Waiting to spark
          </span>
        </div>
        <div className="luxury-card p-4 col-span-2 lg:col-span-1 flex items-center justify-center">
          <ProgressRing percentage={stats?.completion_percentage ?? 0} size={96} label="Complete" />
        </div>
      </div>

      {/* Chart + Countdown / Dream of the Month */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="luxury-card p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-xl font-semibold">Monthly Progress</h2>
              <p className="text-xs text-[var(--text-muted)]">Dreams added vs. completed over the last 6 months</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.monthly_progress || []}>
                <defs>
                  <linearGradient id="colorAdded" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E9E2F7" stopOpacity={0.9} />
                    <stop offset="95%" stopColor="#E9E2F7" stopOpacity={0.1} />
                  </linearGradient>
                  <linearGradient id="colorDone" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#DCE9DC" stopOpacity={0.9} />
                    <stop offset="95%" stopColor="#DCE9DC" stopOpacity={0.1} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="added" name="Added" stroke="#9A84C2" fillOpacity={1} fill="url(#colorAdded)" />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#5A8F69" fillOpacity={1} fill="url(#colorDone)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Deadlines & Countdown Widget */}
        <div className="luxury-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-semibold">Upcoming Countdowns</h2>
              <CalendarClock className="w-5 h-5 text-[#9B5B78]" />
            </div>
            <div className="space-y-3">
              {stats?.upcoming_goals.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                  Set target dates on your dreams to see live countdowns here.
                </p>
              ) : (
                stats?.upcoming_goals.map((g) => {
                  const days = daysUntil(g.target_date)
                  return (
                    <div
                      key={g.id}
                      className="p-3 rounded-2xl bg-[var(--bg-page)] border border-[var(--border-soft)] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{g.title}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{g.target_date}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#F8DDCB] text-[#35313A] text-[11px] font-semibold shrink-0">
                        {days === 0 ? 'Today!' : `${days}d left`}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {dreamOfMonth && (
            <div className="mt-5 p-4 rounded-2xl bg-[#F6DCE5]/45 border border-black/5">
              <span className="text-[10px] uppercase tracking-wider font-semibold text-[#9B4D6A]">
                Dream of the Month
              </span>
              <p className="font-display font-semibold text-base mt-0.5">{dreamOfMonth.title}</p>
            </div>
          )}
        </div>
      </div>

      {/* Recently Added + Favourite Categories + Annual Review */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="luxury-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">Recently Added</h2>
            <Link to="/app/bucket-list" className="text-xs text-[#9B5B78] hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-2.5">
            {stats?.recently_added.map((item) => (
              <div key={item.id} className="flex items-center justify-between p-2.5 rounded-xl hover:bg-black/5">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{item.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {item.category_detail?.name || 'Uncategorized'}
                  </p>
                </div>
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-black/5 capitalize">
                  {item.status.replace('_', ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="luxury-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-semibold">Favourite Categories</h2>
            <Link to="/app/categories" className="text-xs text-[#9B5B78] hover:underline">
              Explore
            </Link>
          </div>
          <div className="space-y-3">
            {stats?.favourite_categories.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Categorize dreams to see your top themes.</p>
            ) : (
              stats?.favourite_categories.map((fc) => (
                <div key={fc.category__id} className="flex items-center justify-between p-3 rounded-xl bg-[var(--bg-page)]">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: fc.category__colour }} />
                    <span className="text-sm font-medium">{fc.category__name}</span>
                  </div>
                  <span className="text-xs font-semibold">{fc.count} dreams</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="luxury-card p-6 bg-gradient-to-br from-[#DCE9DC]/40 to-transparent">
          <h2 className="font-display text-lg font-semibold">{stats?.annual_review.year} Annual Review</h2>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            You’ve completed <strong>{stats?.annual_review.completed_count || 0}</strong> dreams this year!
          </p>
          <div className="mt-4 space-y-2">
            {stats?.annual_review.items.slice(0, 4).map((item) => (
              <div key={item.id} className="flex items-center gap-2 text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">{item.title}</span>
              </div>
            ))}
          </div>
          <Link
            to="/app/memories"
            className="inline-block mt-5 text-xs font-semibold text-[#35313A] underline"
          >
            Open Digital Scrapbook →
          </Link>
        </div>
      </div>

      <DreamFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(_, wasCompletedNow) => {
          if (wasCompletedNow) celebrate()
          else showToast('Dream added to your bucket list!', 'success')
          fetchDashboard()
        }}
        bucketLists={bucketLists}
        categories={categories}
      />

      {/* Onboarding Wizard */}
      {showOnboarding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="luxury-card max-w-lg w-full p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#F6DCE5] flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-7 h-7 text-[#9B4D6A]" />
            </div>
            <h2 className="font-display text-2xl font-bold">Welcome to your Little Bucket List!</h2>
            <p className="text-sm text-[var(--text-muted)] mt-2 leading-relaxed">
              Your personal digital planner & scrapbook is ready. Start by adding your first dream, exploring curated
              collections, or planning an upcoming adventure.
            </p>
            <div className="flex justify-center gap-3 mt-6">
              <button
                onClick={() => {
                  completeOnboarding()
                  setModalOpen(true)
                }}
                className="px-6 py-2.5 rounded-full bg-[#35313A] text-white text-sm font-medium cursor-pointer"
              >
                Add My First Dream
              </button>
              <button
                onClick={completeOnboarding}
                className="px-5 py-2.5 rounded-full border border-black/10 text-sm cursor-pointer"
              >
                Explore First
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
