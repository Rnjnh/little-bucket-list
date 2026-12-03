import React, { useCallback, useEffect, useState } from 'react'
import { Bookmark, Dice5, Heart, MapPin, Plus, Search, Sparkles } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import type { Category, InspirationCollection, InspirationIdea } from '../types'

export const ExplorePage: React.FC = () => {
  const { showToast } = useToast()
  const [collections, setCollections] = useState<InspirationCollection[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [ideas, setIdeas] = useState<InspirationIdea[]>([])
  const [loading, setLoading] = useState(true)

  const [tab, setTab] = useState<'all' | 'trending' | 'editors_pick' | 'seasonal'>('all')
  const [selectedCollection, setSelectedCollection] = useState<number | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [randomIdea, setRandomIdea] = useState<InspirationIdea | null>(null)

  const fetchIdeas = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (tab === 'trending') params.set('is_trending', 'true')
      if (tab === 'editors_pick') params.set('is_editors_pick', 'true')
      if (tab === 'seasonal') params.set('season', 'Summer')
      if (selectedCollection) params.set('collection', String(selectedCollection))
      if (selectedCategory) params.set('category', String(selectedCategory))
      if (search.trim()) params.set('search', search.trim())

      const res = await api.get<{ results: InspirationIdea[] }>(`/inspiration/ideas/?${params.toString()}`)
      setIdeas(res.data.results || [])
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setLoading(false)
    }
  }, [tab, selectedCollection, selectedCategory, search, showToast])

  useEffect(() => {
    Promise.all([
      api.get<InspirationCollection[]>('/inspiration/collections/'),
      api.get<Category[]>('/bucketlists/categories/'),
    ])
      .then(([colRes, catRes]) => {
        setCollections(colRes.data)
        setCategories(catRes.data)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    fetchIdeas()
  }, [fetchIdeas])

  const handleRandomGenerator = async () => {
    try {
      const res = await api.get<InspirationIdea>('/inspiration/ideas/random_idea/')
      setRandomIdea(res.data)
    } catch {
      showToast('No inspiration ideas available.', 'info')
    }
  }

  const handleLike = async (idea: InspirationIdea) => {
    try {
      const res = await api.post<{ liked: boolean; likes_count: number }>(`/inspiration/ideas/${idea.id}/like/`)
      setIdeas((prev) =>
        prev.map((i) => (i.id === idea.id ? { ...i, is_liked: res.data.liked, likes_count: res.data.likes_count } : i))
      )
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleSaveToWishlist = async (idea: InspirationIdea) => {
    try {
      await api.post('/inspiration/saved/', { idea: idea.id })
      setIdeas((prev) => prev.map((i) => (i.id === idea.id ? { ...i, is_saved: true } : i)))
      showToast('Saved to your Wishlist!', 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleAddToBucketList = async (idea: InspirationIdea) => {
    try {
      await api.post(`/inspiration/ideas/${idea.id}/save_to_bucket_list/`)
      showToast(`"${idea.title}" added to your Bucket List! ✨`, 'success')
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Explore Dreams</h1>
          <p className="text-sm text-[var(--text-muted)]">Curated collections, seasonal ideas, and sparks of wonder.</p>
        </div>
        <button
          onClick={handleRandomGenerator}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#35313A] text-[#FFF9F2] text-xs font-medium hover:opacity-90 cursor-pointer"
        >
          <Dice5 className="w-4 h-4" /> Random Dream Generator
        </button>
      </div>

      {randomIdea && (
        <div className="luxury-card p-6 bg-gradient-to-r from-[#F6DCE5]/45 to-[#E9E2F7]/45 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={randomIdea.cover_display}
              alt={randomIdea.title}
              className="w-16 h-16 rounded-2xl object-cover shrink-0"
            />
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-[#9B4D6A] inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Spontaneous Idea
              </span>
              <h3 className="font-display text-xl font-bold">{randomIdea.title}</h3>
              <p className="text-xs text-[var(--text-muted)]">{randomIdea.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleAddToBucketList(randomIdea)}
              className="px-4 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer"
            >
              Add to Bucket List
            </button>
            <button onClick={() => setRandomIdea(null)} className="px-3 py-2 text-xs text-[var(--text-muted)]">
              Close
            </button>
          </div>
        </div>
      )}

      {/* Featured Collections */}
      <div>
        <h2 className="font-display text-xl font-semibold mb-3">Featured Collections</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {collections.map((col) => (
            <button
              key={col.id}
              onClick={() => setSelectedCollection(selectedCollection === col.id ? null : col.id)}
              className={`text-left luxury-card overflow-hidden flex items-center gap-4 p-3 transition cursor-pointer ${
                selectedCollection === col.id ? 'ring-2 ring-[#C45C7E]' : 'hover:shadow-md'
              }`}
            >
              <img
                src={col.cover_display || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&q=80'}
                alt={col.title}
                className="w-20 h-20 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-sm truncate">{col.title}</h3>
                <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-0.5">{col.description}</p>
                <span className="text-[11px] text-[#9B4D6A] font-medium mt-1 inline-block">
                  {col.ideas_count} ideas
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {[
          { key: 'all', label: 'All Ideas' },
          { key: 'trending', label: 'Trending' },
          { key: 'editors_pick', label: "Editor's Picks" },
          { key: 'seasonal', label: 'Seasonal' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
              tab === t.key ? 'bg-[#35313A] text-white' : 'bg-[var(--bg-card)] border border-[var(--border-soft)]'
            }`}
          >
            {t.label}
          </button>
        ))}

        <select
          value={selectedCategory || ''}
          onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : null)}
          className="px-3 py-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] text-xs"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <div className="relative ml-auto min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search inspiration..."
            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] text-xs"
          />
        </div>
      </div>

      {/* Ideas Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-black/5" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {ideas.map((idea) => (
            <div key={idea.id} className="luxury-card overflow-hidden flex flex-col">
              <div className="h-52 relative bg-[#F6DCE5]/30 overflow-hidden">
                <img
                  src={idea.cover_display || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80'}
                  alt={idea.title}
                  className="w-full h-full object-cover"
                />
                {idea.category_detail && (
                  <span
                    className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-medium text-[#35313A]"
                    style={{ backgroundColor: idea.category_detail.colour }}
                  >
                    {idea.category_detail.name}
                  </span>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-display text-lg font-semibold">{idea.title}</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 flex-1">{idea.description}</p>
                {idea.location && (
                  <p className="text-[11px] text-[var(--text-muted)] mt-2 inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {idea.location}
                  </p>
                )}

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-black/5">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleLike(idea)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full hover:bg-black/5 cursor-pointer"
                    >
                      <Heart className={`w-3.5 h-3.5 ${idea.is_liked ? 'fill-[#C45C7E] text-[#C45C7E]' : ''}`} />
                      {idea.likes_count}
                    </button>
                    <button
                      onClick={() => handleSaveToWishlist(idea)}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full hover:bg-black/5 cursor-pointer"
                      title="Save to Wishlist"
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${idea.is_saved ? 'fill-[#35313A]' : ''}`} />
                    </button>
                  </div>
                  <button
                    onClick={() => handleAddToBucketList(idea)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#35313A] text-white text-xs font-medium hover:opacity-90 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Dream
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
