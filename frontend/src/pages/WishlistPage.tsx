import React, { useEffect, useState } from 'react'
import { ArrowRight, Bookmark, Plus, Trash2 } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../context/ToastContext'
import type { SavedIdea } from '../types'

export const WishlistPage: React.FC = () => {
  const { showToast } = useToast()
  const [saved, setSaved] = useState<SavedIdea[]>([])
  const [loading, setLoading] = useState(true)
  const [customTitle, setCustomTitle] = useState('')
  const [customLocation, setCustomLocation] = useState('')
  const [collectionName, setCollectionName] = useState('Saved Wishlist')

  const fetchSaved = async () => {
    setLoading(true)
    try {
      const res = await api.get<SavedIdea[]>('/inspiration/saved/')
      setSaved(res.data)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSaved()
  }, [])

  const handleAddBookmark = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customTitle.trim()) return
    try {
      await api.post('/inspiration/saved/', {
        custom_title: customTitle,
        location: customLocation,
        collection_name: collectionName,
      })
      setCustomTitle('')
      setCustomLocation('')
      showToast('Bookmarked to wishlist!', 'success')
      fetchSaved()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleMoveToBucketList = async (id: number) => {
    try {
      await api.post(`/inspiration/saved/${id}/move_to_bucket_list/`)
      showToast('Moved to your Bucket List! ✨', 'success')
      fetchSaved()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleRemove = async (id: number) => {
    try {
      await api.delete(`/inspiration/saved/${id}/`)
      setSaved((prev) => prev.filter((s) => s.id !== id))
      showToast('Removed from wishlist.', 'info')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Wishlist & Saved Ideas</h1>
        <p className="text-sm text-[var(--text-muted)]">Bookmark destinations, activities, and sparks before committing them to your list.</p>
      </div>

      <form onSubmit={handleAddBookmark} className="luxury-card p-4 flex flex-wrap gap-3 items-center">
        <input
          value={customTitle}
          onChange={(e) => setCustomTitle(e.target.value)}
          placeholder="Bookmark a destination or activity..."
          className="flex-1 min-w-[200px] px-3.5 py-2 rounded-xl border border-black/10 text-sm"
        />
        <input
          value={customLocation}
          onChange={(e) => setCustomLocation(e.target.value)}
          placeholder="Location (optional)"
          className="px-3.5 py-2 rounded-xl border border-black/10 text-sm"
        />
        <input
          value={collectionName}
          onChange={(e) => setCollectionName(e.target.value)}
          placeholder="Collection"
          className="px-3.5 py-2 rounded-xl border border-black/10 text-sm"
        />
        <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer">
          <Plus className="w-4 h-4" /> Bookmark
        </button>
      </form>

      {loading ? (
        <div className="h-40 rounded-2xl bg-black/5 animate-pulse" />
      ) : saved.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save ideas from Explore Dreams or bookmark destinations above."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {saved.map((item) => {
            const title = item.idea_detail?.title || item.custom_title
            const location = item.idea_detail?.location || item.location
            const img = item.idea_detail?.cover_display || item.image_url
            return (
              <div key={item.id} className="luxury-card overflow-hidden flex flex-col">
                {img && <img src={img} alt={title} className="h-40 w-full object-cover" />}
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-[#9B5B78] inline-flex items-center gap-1">
                    <Bookmark className="w-3 h-3" /> {item.collection_name}
                  </span>
                  <h3 className="font-display text-lg font-semibold mt-1">{title}</h3>
                  {location && <p className="text-xs text-[var(--text-muted)] mt-1">{location}</p>}

                  <div className="mt-auto pt-4 flex items-center justify-between border-t border-black/5">
                    <button
                      onClick={() => handleMoveToBucketList(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#35313A] hover:underline cursor-pointer"
                    >
                      Move to Bucket List <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => handleRemove(item.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
