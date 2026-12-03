import React, { useEffect, useState } from 'react'
import { Copy, ExternalLink, Eye, Globe, Lock, Share2 } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { BucketList, SharedList } from '../types'

export const SharedListsPage: React.FC = () => {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [bucketLists, setBucketLists] = useState<BucketList[]>([])
  const [shares, setShares] = useState<SharedList[]>([])

  const fetchAll = async () => {
    try {
      const [blRes, shRes] = await Promise.all([
        api.get<BucketList[]>('/bucketlists/lists/'),
        api.get<SharedList[]>('/social/shares/'),
      ])
      setBucketLists(blRes.data)
      setShares(shRes.data)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  useEffect(() => {
    fetchAll()
  }, [])

  const upsertShare = async (bucketListId: number, patch: Partial<SharedList>) => {
    try {
      await api.post('/social/shares/', { bucket_list: bucketListId, ...patch })
      showToast('Sharing settings updated!', 'success')
      fetchAll()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/shared/${token}`
    navigator.clipboard.writeText(url)
    showToast('Shareable link copied!', 'success')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Sharing & Public Profile</h1>
          <p className="text-sm text-[var(--text-muted)]">Control who can view your bucket lists and memories.</p>
        </div>
        {user?.profile?.is_public_profile && (
          <a
            href={`/u/${user.username}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E9E2F7] text-[#35313A] text-xs font-medium"
          >
            <ExternalLink className="w-3.5 h-3.5" /> View Public Profile
          </a>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {bucketLists.map((bl) => {
          const share = shares.find((s) => s.bucket_list === bl.id)
          const visibility = share?.visibility || 'private'
          return (
            <div key={bl.id} className="luxury-card p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-xl font-semibold">{bl.title}</h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {bl.items_count} dreams • {bl.completed_count} completed
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-black/5 text-xs capitalize">
                  {visibility === 'private' ? <Lock className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                  {visibility}
                </span>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => upsertShare(bl.id, { visibility: e.target.value as SharedList['visibility'] })}
                  className="w-full px-3 py-2 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                >
                  <option value="private">Private (Only me)</option>
                  <option value="unlisted">Unlisted (Anyone with the link)</option>
                  <option value="public">Public (Visible on my public profile)</option>
                </select>
              </div>

              {share && (
                <>
                  <div className="flex flex-wrap gap-4 text-xs pt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={share.show_memories}
                        onChange={(e) => upsertShare(bl.id, { show_memories: e.target.checked })}
                      />
                      Show Public Memories
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={share.show_notes}
                        onChange={(e) => upsertShare(bl.id, { show_notes: e.target.checked })}
                      />
                      Show Notes
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={share.show_budget}
                        onChange={(e) => upsertShare(bl.id, { show_budget: e.target.checked })}
                      />
                      Show Budget
                    </label>
                  </div>

                  {visibility !== 'private' && (
                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-black/5">
                      <span className="text-xs text-[var(--text-muted)] inline-flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5" /> {share.views_count} views
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => copyLink(share.share_token)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" /> Copy Link
                        </button>
                        <a
                          href={`/shared/${share.share_token}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-full border border-black/10 hover:bg-black/5"
                          title="Open shared page"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
