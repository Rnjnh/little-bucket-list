import React, { useCallback, useEffect, useState } from 'react'
import { Calendar, Camera, Edit3, Heart, Image as ImageIcon, MapPin, Plus, Search, Trash2, Upload } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../context/ToastContext'
import type { BucketListItem, Memory } from '../types'

export const MemoriesPage: React.FC = () => {
  const { showToast } = useToast()
  const [memories, setMemories] = useState<Memory[]>([])
  const [dreams, setDreams] = useState<BucketListItem[]>([])
  const [view, setView] = useState<'polaroid' | 'timeline'>('polaroid')
  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [editingMemory, setEditingMemory] = useState<Memory | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Memory | null>(null)

  // Form
  const [title, setTitle] = useState('')
  const [caption, setCaption] = useState('')
  const [description, setDescription] = useState('')
  const [reflection, setReflection] = useState('')
  const [memoryDate, setMemoryDate] = useState('')
  const [location, setLocation] = useState('')
  const [linkedDream, setLinkedDream] = useState('')
  const [isPublic, setIsPublic] = useState(false)
  const [files, setFiles] = useState<FileList | null>(null)
  const [imageUrl, setImageUrl] = useState('')

  const fetchMemories = useCallback(async () => {
    try {
      const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
      const [memRes, itemsRes] = await Promise.all([
        api.get<{ results: Memory[] }>(`/memories/${q}`),
        api.get<{ results: BucketListItem[] }>('/bucketlists/items/?is_archived=false'),
      ])
      setMemories(memRes.data.results || [])
      setDreams(itemsRes.data.results || [])
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }, [search, showToast])

  useEffect(() => {
    fetchMemories()
  }, [fetchMemories])

  const startEdit = (mem: Memory) => {
    setEditingMemory(mem)
    setTitle(mem.title)
    setCaption(mem.caption)
    setDescription(mem.description)
    setReflection(mem.reflection)
    setMemoryDate(mem.memory_date || '')
    setLocation(mem.location)
    setLinkedDream(mem.bucket_list_item ? String(mem.bucket_list_item) : '')
    setIsPublic(mem.is_public)
    setImageUrl('')
    setFiles(null)
    setShowCreate(true)
  }

  const resetForm = () => {
    setEditingMemory(null)
    setShowCreate(false)
    setTitle('')
    setCaption('')
    setDescription('')
    setReflection('')
    setMemoryDate('')
    setLocation('')
    setLinkedDream('')
    setIsPublic(false)
    setImageUrl('')
    setFiles(null)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      if (editingMemory) {
        await api.patch(`/memories/${editingMemory.id}/`, {
          title,
          caption,
          description,
          reflection,
          memory_date: memoryDate || null,
          location,
          bucket_list_item: linkedDream ? Number(linkedDream) : null,
          is_public: isPublic,
        })
        if ((files && files.length > 0) || imageUrl) {
          const photoFd = new FormData()
          if (imageUrl) photoFd.append('image_url', imageUrl)
          if (files) Array.from(files).forEach((f) => photoFd.append('images', f))
          await api.post(`/memories/${editingMemory.id}/upload_photos/`, photoFd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          })
        }
        showToast('Memory updated!', 'success')
      } else {
        const formData = new FormData()
        formData.append('title', title)
        formData.append('caption', caption)
        formData.append('description', description)
        formData.append('reflection', reflection)
        if (memoryDate) formData.append('memory_date', memoryDate)
        formData.append('location', location)
        if (linkedDream) formData.append('bucket_list_item', linkedDream)
        formData.append('is_public', String(isPublic))
        if (imageUrl) formData.append('image_urls', imageUrl)
        if (files) {
          Array.from(files).forEach((f) => formData.append('images', f))
        }
        await api.post('/memories/', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
        showToast('Memory preserved forever! 📸', 'success')
      }
      resetForm()
      fetchMemories()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleToggleFav = async (mem: Memory) => {
    await api.patch(`/memories/${mem.id}/`, { is_favourite: !mem.is_favourite })
    fetchMemories()
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    await api.delete(`/memories/${deleteTarget.id}/`)
    setDeleteTarget(null)
    showToast('Memory removed.', 'info')
    fetchMemories()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">My Little Memories</h1>
          <p className="text-sm text-[var(--text-muted)]">Your personal scrapbook of Polaroid moments and reflections.</p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setView('polaroid')}
            className={`px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer ${
              view === 'polaroid' ? 'bg-[#F6DCE5] text-[#35313A]' : 'border border-[var(--border-soft)]'
            }`}
          >
            Polaroid Scrapbook
          </button>
          <button
            onClick={() => setView('timeline')}
            className={`px-3.5 py-2 rounded-full text-xs font-medium cursor-pointer ${
              view === 'timeline' ? 'bg-[#F6DCE5] text-[#35313A]' : 'border border-[var(--border-soft)]'
            }`}
          >
            Timeline View
          </button>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Save Memory
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="luxury-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">
            {editingMemory ? 'Edit Memory' : 'Preserve a New Memory'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Memory Title *" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Polaroid Caption" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input type="date" value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <select value={linkedDream} onChange={(e) => setLinkedDream(e.target.value)} className="px-3.5 py-2 rounded-xl border border-black/10 text-sm">
              <option value="">Attach to a Dream (optional)</option>
              {dreams.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title}
                </option>
              ))}
            </select>
            <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Photo URL (optional)" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          </div>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What happened?" rows={2} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          <textarea value={reflection} onChange={(e) => setReflection(e.target.value)} placeholder="Personal reflection..." rows={2} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-black/20 text-xs cursor-pointer hover:bg-black/5">
              <Upload className="w-4 h-4" />
              <span>{files && files.length > 0 ? `${files.length} photo(s) selected` : 'Upload multiple photos'}</span>
              <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => setFiles(e.target.files)} />
            </label>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              <span>Allow on Public Profile</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer">
              {editingMemory ? 'Save Changes' : 'Save Memory'}
            </button>
          </div>
        </form>
      )}

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search memories by title, caption, or place..."
          className="w-full pl-10 pr-4 py-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] text-xs"
        />
      </div>

      {memories.length === 0 ? (
        <EmptyState
          title="Your memory scrapbook is ready"
          description="After completing a dream or experiencing a sweet little moment, save photos and reflections here."
          actionLabel="Save First Memory"
          onAction={() => setShowCreate(true)}
        />
      ) : view === 'polaroid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {memories.map((mem, idx) => (
            <div
              key={mem.id}
              className={`polaroid-card transition hover:rotate-0 ${idx % 2 === 0 ? '-rotate-1' : 'rotate-1'}`}
            >
              <div className="h-56 rounded-md overflow-hidden bg-[#F6DCE5]/30 relative">
                {mem.photos[0]?.image_display ? (
                  <img src={mem.photos[0].image_display} alt={mem.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-[var(--text-muted)]">
                    <Camera className="w-8 h-8 mb-1 opacity-40" />
                    <span className="text-xs">No photo attached</span>
                  </div>
                )}
                {mem.photos.length > 1 && (
                  <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/60 text-white text-[10px] inline-flex items-center gap-1">
                    <ImageIcon className="w-3 h-3" /> +{mem.photos.length - 1}
                  </span>
                )}
              </div>

              <div className="pt-3 px-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display font-semibold text-base">{mem.title}</h3>
                  <div className="flex items-center gap-1">
                    <button onClick={() => handleToggleFav(mem)} className="p-1 cursor-pointer">
                      <Heart className={`w-4 h-4 ${mem.is_favourite ? 'fill-[#C45C7E] text-[#C45C7E]' : 'opacity-40'}`} />
                    </button>
                    <button onClick={() => startEdit(mem)} className="p-1 opacity-60 hover:opacity-100 cursor-pointer" title="Edit">
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button onClick={() => setDeleteTarget(mem)} className="p-1 text-rose-500 opacity-70 hover:opacity-100 cursor-pointer" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {mem.caption && <p className="text-xs italic text-[var(--text-muted)] mt-0.5">{mem.caption}</p>}
                {mem.reflection && <p className="text-xs mt-2 line-clamp-2">{mem.reflection}</p>}
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mt-3 pt-2 border-t border-black/5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {mem.location || 'Somewhere special'}
                  </span>
                  <span>{mem.memory_date || mem.created_at.slice(0, 10)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4 border-l-2 border-[#F6DCE5] pl-6 ml-3">
          {memories.map((mem) => (
            <div key={mem.id} className="luxury-card p-5 relative">
              <span className="w-3 h-3 rounded-full bg-[#C45C7E] absolute -left-[31px] top-6 ring-4 ring-[var(--bg-page)]" />
              <div className="flex flex-col sm:flex-row gap-4">
                {mem.photos[0]?.image_display && (
                  <img src={mem.photos[0].image_display} alt={mem.title} className="w-full sm:w-36 h-28 object-cover rounded-xl shrink-0" />
                )}
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#9B5B78] font-medium inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {mem.memory_date || mem.created_at.slice(0, 10)}
                    </span>
                    <button onClick={() => setDeleteTarget(mem)} className="text-rose-500 text-xs hover:underline cursor-pointer">
                      Delete
                    </button>
                  </div>
                  <h3 className="font-display text-xl font-semibold mt-1">{mem.title}</h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">{mem.description || mem.caption}</p>
                  {mem.reflection && <p className="text-xs italic mt-2">“{mem.reflection}”</p>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this memory?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
