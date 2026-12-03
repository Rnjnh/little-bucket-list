import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowLeft, Plus, ShieldCheck, Trash2 } from 'lucide-react'
import { api, extractErrorMessage } from '../../api/client'
import { BrandLogo } from '../../components/BrandLogo'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useToast } from '../../context/ToastContext'
import type { Category, InspirationIdea } from '../../types'

type AdminTab = 'overview' | 'users' | 'categories' | 'inspiration' | 'moderation' | 'content'

interface OverviewData {
  total_users: number
  active_users: number
  total_dreams: number
  completed_dreams: number
  completion_rate: number
  total_memories: number
  popular_categories: Array<{ category__id: number; category__name: string; count: number }>
  recent_registrations: Array<{ id: number; email: string; username: string; role: string; created_at: string }>
  activity_chart: Array<{ month: string; users: number; dreams: number }>
}

interface AdminUser {
  id: number
  email: string
  username: string
  display_name: string
  role: 'user' | 'admin'
  is_active: boolean
  dreams_count: number
}

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast()
  const [tab, setTab] = useState<AdminTab>('overview')
  const [overview, setOverview] = useState<OverviewData | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [userSearch, setUserSearch] = useState('')
  const [categories, setCategories] = useState<Category[]>([])
  const [ideas, setIdeas] = useState<InspirationIdea[]>([])
  const [moderation, setModeration] = useState<{ public_lists: Array<{ id: number; bucket_list_title: string; visibility: string; views_count: number }>; reports: Array<{ id: number; reason: string; status: string; reporter_email: string }> }>({
    public_lists: [],
    reports: [],
  })
  const [auditLogs, setAuditLogs] = useState<Array<{ id: number; admin_email: string; action: string; target_type: string; created_at: string }>>([])
  const [faqs, setFaqs] = useState<Array<{ id: number; question: string; answer: string }>>([])

  const [newCatName, setNewCatName] = useState('')
  const [newIdeaTitle, setNewIdeaTitle] = useState('')
  const [newIdeaLocation, setNewIdeaLocation] = useState('')
  const [newFaqQ, setNewFaqQ] = useState('')
  const [newFaqA, setNewFaqA] = useState('')
  const [deleteUserTarget, setDeleteUserTarget] = useState<AdminUser | null>(null)

  const loadTab = async () => {
    try {
      if (tab === 'overview') {
        const res = await api.get<OverviewData>('/core/admin/overview/')
        setOverview(res.data)
      } else if (tab === 'users') {
        const res = await api.get<AdminUser[]>(`/core/admin/users/?search=${encodeURIComponent(userSearch)}`)
        setUsers(res.data)
      } else if (tab === 'categories') {
        const res = await api.get<Category[]>('/core/admin/categories/')
        setCategories(res.data)
      } else if (tab === 'inspiration') {
        const res = await api.get<{ results: InspirationIdea[] }>('/inspiration/ideas/')
        setIdeas(res.data.results || [])
      } else if (tab === 'moderation') {
        const res = await api.get('/core/admin/moderation/')
        setModeration(res.data)
      } else if (tab === 'content') {
        const [faqRes, logRes] = await Promise.all([
          api.get('/core/admin/faqs/'),
          api.get('/core/admin/audit-logs/'),
        ])
        setFaqs(faqRes.data)
        setAuditLogs(logRes.data)
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to load admin data.'), 'error')
    }
  }

  useEffect(() => {
    loadTab()
  }, [tab, userSearch])

  const handleToggleUserActive = async (u: AdminUser) => {
    await api.patch(`/core/admin/users/${u.id}/`, { is_active: !u.is_active })
    showToast('User status updated.', 'success')
    loadTab()
  }

  const handleToggleUserRole = async (u: AdminUser) => {
    await api.patch(`/core/admin/users/${u.id}/`, { role: u.role === 'admin' ? 'user' : 'admin' })
    showToast('User role updated.', 'success')
    loadTab()
  }

  const handleDeleteUser = async () => {
    if (!deleteUserTarget) return
    await api.delete(`/core/admin/users/${deleteUserTarget.id}/`)
    setDeleteUserTarget(null)
    showToast('User deleted.', 'info')
    loadTab()
  }

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim()) return
    await api.post('/core/admin/categories/', { name: newCatName, colour: '#F6DCE5', is_visible: true })
    setNewCatName('')
    showToast('Global category created.', 'success')
    loadTab()
  }

  const handleCreateIdea = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newIdeaTitle.trim()) return
    await api.post('/inspiration/ideas/', {
      title: newIdeaTitle,
      location: newIdeaLocation,
      is_featured: true,
    })
    setNewIdeaTitle('')
    setNewIdeaLocation('')
    showToast('Inspiration idea added!', 'success')
    loadTab()
  }

  const handleCreateFaq = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFaqQ.trim() || !newFaqA.trim()) return
    await api.post('/core/admin/faqs/', { question: newFaqQ, answer: newFaqA, is_published: true })
    setNewFaqQ('')
    setNewFaqA('')
    showToast('FAQ added!', 'success')
    loadTab()
  }

  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-soft)] bg-[var(--bg-card)] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <BrandLogo size="sm" />
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#E9E2F7] text-[#35313A] text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Admin Console
          </span>
        </div>
        <Link to="/app" className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to User App
        </Link>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'overview', label: 'Overview & Analytics' },
            { id: 'users', label: 'User Management' },
            { id: 'categories', label: 'Categories' },
            { id: 'inspiration', label: 'Inspiration' },
            { id: 'moderation', label: 'Moderation' },
            { id: 'content', label: 'Site Content & Audit Logs' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as AdminTab)}
              className={`px-4 py-2 rounded-full text-xs font-medium cursor-pointer ${
                tab === t.id ? 'bg-[#35313A] text-white' : 'bg-[var(--bg-card)] border border-[var(--border-soft)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'overview' && overview && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="luxury-card p-5">
                <span className="text-xs text-[var(--text-muted)]">Total Users</span>
                <p className="font-display text-3xl font-bold mt-1">{overview.total_users}</p>
              </div>
              <div className="luxury-card p-5">
                <span className="text-xs text-[var(--text-muted)]">Active Users</span>
                <p className="font-display text-3xl font-bold mt-1">{overview.active_users}</p>
              </div>
              <div className="luxury-card p-5">
                <span className="text-xs text-[var(--text-muted)]">Total Dreams</span>
                <p className="font-display text-3xl font-bold mt-1">{overview.total_dreams}</p>
              </div>
              <div className="luxury-card p-5">
                <span className="text-xs text-[var(--text-muted)]">Completed</span>
                <p className="font-display text-3xl font-bold mt-1">{overview.completed_dreams}</p>
              </div>
              <div className="luxury-card p-5">
                <span className="text-xs text-[var(--text-muted)]">Memories</span>
                <p className="font-display text-3xl font-bold mt-1">{overview.total_memories}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="luxury-card p-6 lg:col-span-2">
                <h2 className="font-display text-lg font-semibold mb-4">Platform Growth & Activity</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.activity_chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
                      <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="users" name="New Users" fill="#E9E2F7" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="dreams" name="Dreams Created" fill="#F6DCE5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="luxury-card p-6">
                <h2 className="font-display text-lg font-semibold mb-3">Popular Categories</h2>
                <div className="space-y-2.5">
                  {overview.popular_categories.map((c) => (
                    <div key={c.category__id} className="flex justify-between text-xs p-2.5 rounded-xl bg-[var(--bg-page)]">
                      <span>{c.category__name}</span>
                      <strong>{c.count}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'users' && (
          <div className="luxury-card p-6 space-y-4">
            <div className="flex justify-between items-center gap-4">
              <h2 className="font-display text-xl font-semibold">Users ({users.length})</h2>
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users..."
                className="px-3.5 py-2 rounded-xl border border-black/10 text-xs"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/10 text-[var(--text-muted)]">
                    <th className="py-2">Email</th>
                    <th className="py-2">Username</th>
                    <th className="py-2">Role</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Dreams</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 font-medium">{u.email}</td>
                      <td className="py-3">{u.username}</td>
                      <td className="py-3 capitalize">{u.role}</td>
                      <td className="py-3">{u.is_active ? 'Active' : 'Inactive'}</td>
                      <td className="py-3">{u.dreams_count}</td>
                      <td className="py-3 text-right space-x-2">
                        <button onClick={() => handleToggleUserActive(u)} className="underline cursor-pointer">
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onClick={() => handleToggleUserRole(u)} className="underline cursor-pointer">
                          Toggle Role
                        </button>
                        <button onClick={() => setDeleteUserTarget(u)} className="text-rose-600 underline cursor-pointer">
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'categories' && (
          <div className="luxury-card p-6 space-y-4">
            <form onSubmit={handleCreateCategory} className="flex gap-2 max-w-md">
              <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New global category name" className="flex-1 px-3 py-2 rounded-xl border border-black/10 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#35313A] text-white text-xs cursor-pointer">
                <Plus className="w-4 h-4 inline" /> Add
              </button>
            </form>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {categories.map((c) => (
                <div key={c.id} className="p-3 rounded-xl border border-[var(--border-soft)] flex items-center justify-between text-xs">
                  <span>{c.name}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await api.patch(`/core/admin/categories/${c.id}/`, { is_visible: !c.is_visible })
                        loadTab()
                      }}
                      className="underline cursor-pointer"
                    >
                      {c.is_visible ? 'Hide' : 'Show'}
                    </button>
                    <button
                      onClick={async () => {
                        await api.delete(`/core/admin/categories/${c.id}/`)
                        loadTab()
                      }}
                      className="text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'inspiration' && (
          <div className="luxury-card p-6 space-y-4">
            <form onSubmit={handleCreateIdea} className="flex flex-wrap gap-2">
              <input value={newIdeaTitle} onChange={(e) => setNewIdeaTitle(e.target.value)} placeholder="New inspiration idea title" className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-black/10 text-xs" />
              <input value={newIdeaLocation} onChange={(e) => setNewIdeaLocation(e.target.value)} placeholder="Location" className="px-3 py-2 rounded-xl border border-black/10 text-xs" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#35313A] text-white text-xs cursor-pointer">Add Idea</button>
            </form>
            <div className="space-y-2">
              {ideas.map((idea) => (
                <div key={idea.id} className="p-3 rounded-xl border border-[var(--border-soft)] flex items-center justify-between text-xs">
                  <span><strong>{idea.title}</strong> ({idea.location || 'Anywhere'})</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={async () => {
                        await api.patch(`/inspiration/ideas/${idea.id}/`, { is_featured: !idea.is_featured })
                        loadTab()
                      }}
                      className="underline cursor-pointer"
                    >
                      {idea.is_featured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button
                      onClick={async () => {
                        await api.delete(`/inspiration/ideas/${idea.id}/`)
                        loadTab()
                      }}
                      className="text-rose-600 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'moderation' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="luxury-card p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Publicly Shared Lists</h2>
              {moderation.public_lists.map((sl) => (
                <div key={sl.id} className="p-3 rounded-xl border border-[var(--border-soft)] flex justify-between items-center text-xs">
                  <span>{sl.bucket_list_title} ({sl.visibility})</span>
                  <button
                    onClick={async () => {
                      await api.patch('/core/admin/moderation/', { share_id: sl.id, visibility: 'private' })
                      loadTab()
                    }}
                    className="text-rose-600 underline cursor-pointer"
                  >
                    Make Private
                  </button>
                </div>
              ))}
            </div>
            <div className="luxury-card p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Reported Content</h2>
              {moderation.reports.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No pending reports.</p>
              ) : (
                moderation.reports.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl border border-[var(--border-soft)] text-xs space-y-2">
                    <p><strong>Reason:</strong> {r.reason}</p>
                    <p className="text-[var(--text-muted)]">Status: {r.status}</p>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          await api.patch('/core/admin/moderation/', { report_id: r.id, status: 'removed' })
                          showToast('Content removed.', 'info')
                          loadTab()
                        }}
                        className="text-rose-600 underline cursor-pointer"
                      >
                        Remove Content
                      </button>
                      <button
                        onClick={async () => {
                          await api.patch('/core/admin/moderation/', { report_id: r.id, status: 'dismissed' })
                          showToast('Report dismissed.', 'info')
                          loadTab()
                        }}
                        className="underline cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'content' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="luxury-card p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Manage FAQs</h2>
              <form onSubmit={handleCreateFaq} className="space-y-2">
                <input value={newFaqQ} onChange={(e) => setNewFaqQ(e.target.value)} placeholder="Question" className="w-full px-3 py-2 rounded-xl border border-black/10 text-xs" />
                <textarea value={newFaqA} onChange={(e) => setNewFaqA(e.target.value)} placeholder="Answer" rows={2} className="w-full px-3 py-2 rounded-xl border border-black/10 text-xs" />
                <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#35313A] text-white text-xs cursor-pointer">Add FAQ</button>
              </form>
              <div className="space-y-2 pt-2">
                {faqs.map((f) => (
                  <div key={f.id} className="p-2.5 rounded-xl bg-[var(--bg-page)] text-xs flex justify-between">
                    <span className="font-medium">{f.question}</span>
                    <button
                      onClick={async () => {
                        await api.delete(`/core/admin/faqs/${f.id}/`)
                        loadTab()
                      }}
                      className="text-rose-600 cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="luxury-card p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold">Admin Audit Logs</h2>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {auditLogs.map((l) => (
                  <div key={l.id} className="p-2.5 rounded-xl bg-[var(--bg-page)] text-xs">
                    <strong>{l.action}</strong> on {l.target_type} by {l.admin_email}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteUserTarget)}
        title="Delete user account?"
        message={`Permanently delete ${deleteUserTarget?.email}?`}
        confirmLabel="Delete"
        onConfirm={handleDeleteUser}
        onCancel={() => setDeleteUserTarget(null)}
      />
    </div>
  )
}
