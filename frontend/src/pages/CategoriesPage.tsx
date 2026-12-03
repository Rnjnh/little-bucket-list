import React, { useEffect, useState } from 'react'
import { Plus, Sparkles, Trash2 } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import type { Category } from '../types'

const PASTEL_COLORS = ['#F6DCE5', '#E9E2F7', '#DCE9DC', '#F8DDCB']

export const CategoriesPage: React.FC = () => {
  const { showToast } = useToast()
  const [categories, setCategories] = useState<Category[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [colour, setColour] = useState(PASTEL_COLORS[0])

  const fetchCategories = async () => {
    try {
      const res = await api.get<Category[]>('/bucketlists/categories/')
      setCategories(res.data)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    try {
      await api.post('/bucketlists/categories/', { name, description, colour })
      showToast('Custom category created!', 'success')
      setName('')
      setDescription('')
      setShowCreate(false)
      fetchCategories()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/bucketlists/categories/${id}/`)
      showToast('Category deleted.', 'info')
      fetchCategories()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Categories</h1>
          <p className="text-sm text-[var(--text-muted)]">Organize your dreams across life’s chapters or create your own.</p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Custom Category
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="luxury-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Create Custom Category</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name (e.g., Cozy Sundays)"
              className="px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            />
            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-muted)]">Colour:</span>
              {PASTEL_COLORS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColour(c)}
                  className={`w-7 h-7 rounded-full border-2 cursor-pointer ${colour === c ? 'border-[#35313A]' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer">
              Save Category
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((cat) => (
          <div key={cat.id} className="luxury-card p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ backgroundColor: cat.colour }}>
                  <Sparkles className="w-5 h-5 text-[#35313A]" />
                </div>
                {!cat.is_default && (
                  <button onClick={() => handleDelete(cat.id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
              <h3 className="font-display text-lg font-semibold mt-4">{cat.name}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">{cat.description}</p>
            </div>

            <div className="mt-5 pt-3 border-t border-black/5">
              <div className="flex justify-between text-xs mb-1.5">
                <span>{cat.dreams_count} dreams</span>
                <span className="font-semibold">{cat.completion_percentage}%</span>
              </div>
              <div className="h-2 rounded-full bg-black/5 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${cat.completion_percentage}%`, backgroundColor: cat.colour }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
