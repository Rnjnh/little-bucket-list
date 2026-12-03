import React, { useEffect, useState } from 'react'
import { Download, Upload, User as UserIcon } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { applyThemePreferences, useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { BucketListItem } from '../types'

export const SettingsPage: React.FC = () => {
  const { user, setUser, logout } = useAuth()
  const { showToast } = useToast()

  const [displayName, setDisplayName] = useState('')
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [location, setLocation] = useState('')
  const [interests, setInterests] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [dreamOfMonth, setDreamOfMonth] = useState('')
  const [dreams, setDreams] = useState<BucketListItem[]>([])

  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light')
  const [pastelTheme, setPastelTheme] = useState<'blush' | 'lavender' | 'sage' | 'peach'>('blush')
  const [emailReminders, setEmailReminders] = useState(true)

  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [emailPw, setEmailPw] = useState('')
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePw, setDeletePw] = useState('')

  useEffect(() => {
    if (user) {
      setDisplayName(user.profile?.display_name || '')
      setUsername(user.username || '')
      setBio(user.profile?.bio || '')
      setLocation(user.profile?.location || '')
      setInterests((user.profile?.interests || []).join(', '))
      setIsPublic(Boolean(user.profile?.is_public_profile))
      setDreamOfMonth(user.profile?.dream_of_the_month ? String(user.profile.dream_of_the_month) : '')
      setThemeMode(user.preferences?.theme_mode || 'light')
      setPastelTheme(user.preferences?.pastel_theme || 'blush')
      setEmailReminders(user.preferences?.email_reminders ?? true)
    }
    api
      .get<{ results: BucketListItem[] }>('/bucketlists/items/?is_archived=false')
      .then((res) => setDreams(res.data.results || []))
      .catch(() => {})
  }, [user])

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await api.patch('/auth/me/', {
        username,
        profile: {
          display_name: displayName,
          bio,
          location,
          interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
          is_public_profile: isPublic,
          dream_of_the_month: dreamOfMonth ? Number(dreamOfMonth) : null,
        },
        preferences: {
          theme_mode: themeMode,
          pastel_theme: pastelTheme,
          email_reminders: emailReminders,
        },
      })
      setUser(res.data)
      applyThemePreferences(themeMode, pastelTheme)
      showToast('Profile & preferences saved!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const fd = new FormData()
    fd.append('avatar', file)
    try {
      const res = await api.patch('/auth/me/', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setUser(res.data)
      showToast('Profile photo updated!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      await api.post('/auth/change-password/', { current_password: currentPw, new_password: newPw })
      setCurrentPw('')
      setNewPw('')
      showToast('Password updated!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await api.post('/auth/change-email/', { new_email: newEmail, password: emailPw })
      setNewEmail('')
      setEmailPw('')
      if (user) {
        setUser({ ...user, email: res.data.email, is_email_verified: false })
      }
      showToast(res.data.detail || 'Email updated!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleExportBackup = async () => {
    try {
      const res = await api.get('/auth/export-data/')
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'little-bucket-list-backup.json'
      a.click()
      window.URL.revokeObjectURL(url)
      showToast('Personal data exported!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const res = await api.post('/auth/restore-data/', parsed)
      showToast(res.data.detail || 'Backup restored!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err, 'Invalid backup file.'), 'error')
    }
  }

  const handleDeleteAccount = async () => {
    try {
      await api.delete('/auth/delete-account/', { data: { password: deletePw } })
      await logout()
      showToast('Account deleted permanently.', 'info')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-bold">Profile & Settings</h1>
        <p className="text-sm text-[var(--text-muted)]">Personalize your profile, pastel theme, privacy, and backups.</p>
      </div>

      {/* Profile & Preferences */}
      <form onSubmit={handleSaveProfile} className="luxury-card p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-black/5">
          <div className="w-16 h-16 rounded-full bg-[#F6DCE5] flex items-center justify-center overflow-hidden">
            {user?.profile?.avatar_display ? (
              <img src={user.profile.avatar_display} alt="" className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-7 h-7 text-[#35313A]" />
            )}
          </div>
          <div>
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-black/10 text-xs font-medium cursor-pointer hover:bg-black/5">
              <Upload className="w-3.5 h-3.5" /> Change Profile Photo
              <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
            </label>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              Joined {user?.created_at ? new Date(user.created_at).toLocaleDateString() : ''}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Display Name</label>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Username</label>
            <input value={username} onChange={(e) => setUsername(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Location</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Interests (comma separated)</label>
            <input value={interests} onChange={(e) => setInterests(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium mb-1">Bio</label>
          <textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Dream of the Month</label>
            <select value={dreamOfMonth} onChange={(e) => setDreamOfMonth(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm">
              <option value="">Auto-select</option>
              {dreams.map((d) => (
                <option key={d.id} value={d.id}>{d.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Appearance Mode</label>
            <select value={themeMode} onChange={(e) => setThemeMode(e.target.value as 'light' | 'dark')} className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm">
              <option value="light">Warm Light Mode</option>
              <option value="dark">Cozy Dark Mode</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Pastel Theme</label>
            <select value={pastelTheme} onChange={(e) => setPastelTheme(e.target.value as typeof pastelTheme)} className="w-full px-3 py-2 rounded-xl border border-black/10 text-sm">
              <option value="blush">Soft Blush Pink</option>
              <option value="lavender">Dreamy Lavender</option>
              <option value="sage">Serene Sage</option>
              <option value="peach">Warm Peach</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
            <span>Enable Public Profile (/u/{username})</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={emailReminders} onChange={(e) => setEmailReminders(e.target.checked)} />
            <span>Receive Email Reminders</span>
          </label>
        </div>

        <button type="submit" className="px-6 py-2.5 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer">
          Save Profile & Preferences
        </button>
      </form>

      {/* Change Password & Change Email */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <form onSubmit={handleChangePassword} className="luxury-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Change Password</h2>
          <input type="password" required value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} placeholder="Current password" className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          <input type="password" required minLength={8} value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New password (min 8 chars)" className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          <button type="submit" className="px-5 py-2 rounded-full border border-black/15 text-xs font-medium hover:bg-black/5 cursor-pointer">
            Update Password
          </button>
        </form>

        <form onSubmit={handleChangeEmail} className="luxury-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Change Email</h2>
          <input type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="New email address" className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          <input type="password" required value={emailPw} onChange={(e) => setEmailPw(e.target.value)} placeholder="Confirm with current password" className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          <button type="submit" className="px-5 py-2 rounded-full border border-black/15 text-xs font-medium hover:bg-black/5 cursor-pointer">
            Update Email
          </button>
        </form>
      </div>

      {/* Backup & Restore + Danger Zone */}
      <div className="luxury-card p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold">Data Backup & Account</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#DCE9DC] text-[#35313A] text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Personal Data (JSON)
          </button>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-black/15 text-xs font-medium cursor-pointer hover:bg-black/5">
            <Upload className="w-3.5 h-3.5" /> Restore from JSON Backup
            <input type="file" accept="application/json" className="hidden" onChange={handleRestoreBackup} />
          </label>
          <button
            onClick={() => setDeleteOpen(true)}
            className="ml-auto px-4 py-2 rounded-full bg-rose-50 text-rose-700 text-xs font-medium hover:bg-rose-100 cursor-pointer"
          >
            Delete Account
          </button>
        </div>
      </div>

      {deleteOpen && (
        <div className="luxury-card p-6 border-rose-200 bg-rose-50/40 space-y-3">
          <p className="text-xs font-medium text-rose-800">Enter your password to permanently delete your account:</p>
          <input
            type="password"
            value={deletePw}
            onChange={(e) => setDeletePw(e.target.value)}
            placeholder="Your password"
            className="px-3.5 py-2 rounded-xl border border-rose-200 text-sm bg-white"
          />
          <ConfirmDialog
            open={deleteOpen}
            title="Permanently delete account?"
            message="All your bucket lists, travel plans, and memories will be erased forever."
            confirmLabel="Delete Forever"
            onConfirm={handleDeleteAccount}
            onCancel={() => setDeleteOpen(false)}
          />
        </div>
      )}
    </div>
  )
}
