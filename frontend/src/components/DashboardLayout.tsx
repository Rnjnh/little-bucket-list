import React, { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Award,
  Bell,
  Bookmark,
  Calendar,
  Compass,
  FolderHeart,
  Home,
  Image,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Plane,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react'
import { api } from '../api/client'
import { applyThemePreferences, useAuth } from '../context/AuthContext'
import type { NotificationItem } from '../types'
import { BrandLogo } from './BrandLogo'

const NAV_ITEMS = [
  { to: '/app', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/app/bucket-list', label: 'My Bucket List', icon: ListChecks },
  { to: '/app/explore', label: 'Explore Dreams', icon: Compass },
  { to: '/app/categories', label: 'Categories', icon: FolderHeart },
  { to: '/app/planner', label: 'My Planner', icon: Calendar },
  { to: '/app/travel', label: 'Travel Planner', icon: Plane },
  { to: '/app/memories', label: 'Memories', icon: Image },
  { to: '/app/achievements', label: 'Achievements', icon: Award },
  { to: '/app/calendar', label: 'Calendar', icon: Calendar },
  { to: '/app/wishlist', label: 'Wishlist', icon: Bookmark },
  { to: '/app/shared', label: 'Shared Lists', icon: Share2 },
  { to: '/app/settings', label: 'Settings', icon: Settings },
]

export const DashboardLayout: React.FC = () => {
  const { user, logout, setUser } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Global Search
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<{
    items: Array<{ id: number; title: string; status: string }>
    memories: Array<{ id: number; title: string }>
    travel_plans: Array<{ id: number; title: string; destination_name: string }>
    inspiration_ideas: Array<{ id: number; title: string }>
  } | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)

  // Notifications
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const searchRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false)
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchNotifications = async () => {
    try {
      const [listRes, countRes] = await Promise.all([
        api.get<NotificationItem[]>('/social/notifications/'),
        api.get<{ unread_count: number }>('/social/notifications/unread_count/'),
      ])
      setNotifications(listRes.data)
      setUnreadCount(countRes.data.unread_count)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    api.post('/social/notifications/sync_reminders/').catch(() => {}).finally(fetchNotifications)
  }, [])

  useEffect(() => {
    const q = searchQuery.trim()
    if (q.length < 2) {
      setSearchResults(null)
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/core/search/?q=${encodeURIComponent(q)}`)
        setSearchResults(res.data)
        setSearchOpen(true)
      } catch {
        // ignore
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const handleMarkAllRead = async () => {
    await api.post('/social/notifications/mark_all_read/')
    fetchNotifications()
  }

  const handleToggleDark = async () => {
    if (!user) return
    const nextMode = user.preferences?.theme_mode === 'dark' ? 'light' : 'dark'
    applyThemePreferences(nextMode, user.preferences?.pastel_theme)
    try {
      const res = await api.patch('/auth/me/', { preferences: { theme_mode: nextMode } })
      setUser(res.data)
    } catch {
      // ignore
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const renderNavLinks = (onClick?: () => void) => (
    <nav className="space-y-1 px-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onClick}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-[#F6DCE5] text-[#35313A] shadow-xs'
                  : 'text-[var(--text-muted)] hover:bg-black/5 hover:text-[var(--text-primary)]'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        )
      })}
      {user?.role === 'admin' && (
        <NavLink
          to="/admin"
          onClick={onClick}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium mt-4 transition ${
              isActive
                ? 'bg-[#E9E2F7] text-[#35313A]'
                : 'text-[#7A5E9E] hover:bg-[#E9E2F7]/50'
            }`
          }
        >
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>Admin Dashboard</span>
        </NavLink>
      )}
    </nav>
  )

  return (
    <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-primary)] pb-16 lg:pb-0">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-[var(--border-soft)] bg-[var(--bg-card)] sticky top-0 h-screen overflow-y-auto py-5">
        <div className="px-5 mb-6 flex items-center justify-between">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
        </div>

        <div className="flex-1">{renderNavLinks()}</div>

        <div className="px-4 pt-4 mt-4 border-t border-[var(--border-soft)]">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--text-muted)] hover:bg-black/5"
          >
            <Home className="w-4 h-4" />
            Back to Homepage
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-600 hover:bg-rose-50/70 mt-1 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-[var(--bg-card)] h-full overflow-y-auto py-5 shadow-xl z-10 flex flex-col">
            <div className="px-5 mb-5 flex items-center justify-between">
              <BrandLogo size="sm" />
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg hover:bg-black/5">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1">{renderNavLinks(() => setMobileOpen(false))}</div>
            <div className="px-4 pt-4 border-t border-[var(--border-soft)]">
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-600 hover:bg-rose-50/70"
              >
                <LogOut className="w-4 h-4" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[var(--bg-page)]/85 backdrop-blur-md border-b border-[var(--border-soft)] px-4 sm:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-xl relative">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[var(--border-soft)] hover:bg-black/5"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div ref={searchRef} className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults && setSearchOpen(true)}
                placeholder="Search dreams, memories, trips, ideas..."
                className="w-full pl-10 pr-4 py-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] text-sm focus:outline-none focus:ring-2 focus:ring-[#F6DCE5]"
              />
              {searchOpen && searchResults && (
                <div className="absolute left-0 right-0 mt-2 luxury-card p-3 z-50 max-h-80 overflow-y-auto">
                  <div className="flex justify-between items-center pb-2 mb-2 border-b border-black/5">
                    <span className="text-xs font-medium text-[var(--text-muted)]">Search Results</span>
                    <button onClick={() => setSearchOpen(false)} className="text-xs text-[var(--text-muted)] hover:underline">
                      Close
                    </button>
                  </div>
                  {searchResults.items.length === 0 &&
                  searchResults.memories.length === 0 &&
                  searchResults.travel_plans.length === 0 &&
                  searchResults.inspiration_ideas.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-3 text-center">No matching dreams or memories found.</p>
                  ) : (
                    <div className="space-y-2 text-sm">
                      {searchResults.items.map((i) => (
                        <button
                          key={`i-${i.id}`}
                          onClick={() => {
                            setSearchOpen(false)
                            navigate('/app/bucket-list')
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-black/5 flex justify-between"
                        >
                          <span>{i.title}</span>
                          <span className="text-[11px] text-[var(--text-muted)] capitalize">{i.status.replace('_', ' ')}</span>
                        </button>
                      ))}
                      {searchResults.memories.map((m) => (
                        <button
                          key={`m-${m.id}`}
                          onClick={() => {
                            setSearchOpen(false)
                            navigate('/app/memories')
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-black/5 flex justify-between"
                        >
                          <span>{m.title}</span>
                          <span className="text-[11px] text-[var(--text-muted)]">Memory</span>
                        </button>
                      ))}
                      {searchResults.travel_plans.map((t) => (
                        <button
                          key={`t-${t.id}`}
                          onClick={() => {
                            setSearchOpen(false)
                            navigate('/app/travel')
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-black/5 flex justify-between"
                        >
                          <span>{t.title}</span>
                          <span className="text-[11px] text-[var(--text-muted)]">Travel</span>
                        </button>
                      ))}
                      {searchResults.inspiration_ideas.map((idea) => (
                        <button
                          key={`idea-${idea.id}`}
                          onClick={() => {
                            setSearchOpen(false)
                            navigate('/app/explore')
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-black/5 flex justify-between"
                        >
                          <span>{idea.title}</span>
                          <span className="text-[11px] text-[var(--text-muted)]">Inspiration</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 relative">
            <button
              onClick={handleToggleDark}
              className="p-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] hover:bg-black/5 transition cursor-pointer"
              title="Toggle Light/Dark Mode"
            >
              {user?.preferences?.theme_mode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <div ref={notifRef} className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="p-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] hover:bg-black/5 transition relative cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#C45C7E] text-white text-[10px] flex items-center justify-center font-semibold">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 luxury-card p-4 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-black/5">
                    <span className="font-display font-semibold text-sm">Notifications</span>
                    <button onClick={handleMarkAllRead} className="text-xs text-[#9B5B78] hover:underline cursor-pointer">
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-black/5 mt-1">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-6 text-center">All caught up!</p>
                    ) : (
                      notifications.slice(0, 10).map((n) => (
                        <div
                          key={n.id}
                          onClick={async () => {
                            if (!n.is_read) {
                              await api.post(`/social/notifications/${n.id}/mark_read/`)
                              fetchNotifications()
                            }
                            if (n.link) navigate(n.link)
                            setNotifOpen(false)
                          }}
                          className={`py-2.5 px-2 rounded-lg cursor-pointer hover:bg-black/5 ${!n.is_read ? 'bg-[#F6DCE5]/25' : ''}`}
                        >
                          <p className="text-xs font-semibold">{n.title}</p>
                          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/app/settings"
              className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] hover:bg-black/5"
            >
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#F6DCE5] to-[#E9E2F7] flex items-center justify-center text-xs font-semibold text-[#35313A] overflow-hidden">
                {user?.profile?.avatar_display ? (
                  <img src={user.profile.avatar_display} alt="" className="w-full h-full object-cover" />
                ) : (
                  (user?.profile?.display_name || user?.username || 'D')[0].toUpperCase()
                )}
              </div>
              <span className="hidden sm:inline text-xs font-medium">
                {user?.profile?.display_name || user?.username}
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-card)]/95 backdrop-blur-md border-t border-[var(--border-soft)] flex justify-around py-2 px-1">
        {[
          { to: '/app', label: 'Home', icon: LayoutDashboard, end: true },
          { to: '/app/bucket-list', label: 'Dreams', icon: ListChecks },
          { to: '/app/explore', label: 'Explore', icon: Compass },
          { to: '/app/memories', label: 'Memories', icon: Image },
          { to: '/app/planner', label: 'Planner', icon: Calendar },
        ].map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 text-[10px] px-2 py-1 rounded-lg ${
                  isActive ? 'text-[#9B4D6A] font-semibold' : 'text-[var(--text-muted)]'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
