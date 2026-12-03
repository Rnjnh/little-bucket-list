import React, { useCallback, useEffect, useState } from 'react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  Archive,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileText,
  GripVertical,
  Heart,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { DreamFormModal } from '../components/DreamFormModal'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../context/ToastContext'
import type { BucketList, BucketListItem, Category } from '../types'
import { exportBucketListToPdf } from '../utils/exportPdf'

interface SortableDreamCardProps {
  item: BucketListItem
  viewMode: 'grid' | 'list'
  onEdit: (item: BucketListItem) => void
  onDelete: (item: BucketListItem) => void
  onStatusChange: (item: BucketListItem, status: BucketListItem['status']) => void
  onToggleFavourite: (item: BucketListItem) => void
  onDuplicate: (item: BucketListItem) => void
  onArchiveToggle: (item: BucketListItem) => void
}

const SortableDreamCard: React.FC<SortableDreamCardProps> = ({
  item,
  viewMode,
  onEdit,
  onDelete,
  onStatusChange,
  onToggleFavourite,
  onDuplicate,
  onArchiveToggle,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const statusBadge = {
    pending: 'bg-[#F8DDCB]/70 text-[#35313A]',
    in_progress: 'bg-[#E9E2F7] text-[#35313A]',
    completed: 'bg-[#DCE9DC] text-[#2B593F]',
  }[item.status]

  if (viewMode === 'list') {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="luxury-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3 min-w-0">
          <button {...attributes} {...listeners} className="cursor-grab opacity-40 hover:opacity-100 shrink-0">
            <GripVertical className="w-4 h-4" />
          </button>
          <button
            onClick={() => onStatusChange(item, item.status === 'completed' ? 'pending' : 'completed')}
            className="shrink-0 cursor-pointer"
            title="Toggle Complete"
          >
            <CheckCircle2
              className={`w-5 h-5 ${item.status === 'completed' ? 'text-emerald-600 fill-[#DCE9DC]' : 'text-black/25'}`}
            />
          </button>
          <div className="min-w-0">
            <p className={`font-medium text-sm truncate ${item.status === 'completed' ? 'line-through opacity-60' : ''}`}>
              {item.title}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)] mt-0.5">
              {item.category_detail && <span>{item.category_detail.name}</span>}
              {item.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {item.location}
                </span>
              )}
              {item.target_date && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> {item.target_date}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            value={item.status}
            onChange={(e) => onStatusChange(item, e.target.value as BucketListItem['status'])}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${statusBadge}`}
          >
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <button onClick={() => onToggleFavourite(item)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer">
            <Heart className={`w-4 h-4 ${item.is_favourite ? 'fill-[#C45C7E] text-[#C45C7E]' : 'opacity-45'}`} />
          </button>
          <button onClick={() => onDuplicate(item)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title="Duplicate">
            <Copy className="w-4 h-4 opacity-60" />
          </button>
          <button onClick={() => onEdit(item)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title="Edit">
            <Edit3 className="w-4 h-4 opacity-60" />
          </button>
          <button onClick={() => onArchiveToggle(item)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title={item.is_archived ? 'Restore' : 'Archive'}>
            {item.is_archived ? <RotateCcw className="w-4 h-4 opacity-60" /> : <Archive className="w-4 h-4 opacity-60" />}
          </button>
          <button onClick={() => onDelete(item)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer" title="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={setNodeRef} style={style} className="luxury-card overflow-hidden flex flex-col group">
      <div className="h-44 relative bg-gradient-to-br from-[#F6DCE5]/50 to-[#E9E2F7]/50 overflow-hidden">
        {item.cover_display ? (
          <img src={item.cover_display} alt={item.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-[var(--text-muted)] font-display">
            {item.category_detail?.name || 'Little Dream'}
          </div>
        )}
        <button
          {...attributes}
          {...listeners}
          className="absolute top-3 left-3 p-1.5 rounded-full bg-white/85 text-[#35313A] shadow-xs cursor-grab"
          title="Drag to reorder"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onToggleFavourite(item)}
          className="absolute top-3 right-3 p-2 rounded-full bg-white/85 shadow-xs cursor-pointer"
        >
          <Heart className={`w-4 h-4 ${item.is_favourite ? 'fill-[#C45C7E] text-[#C45C7E]' : 'text-[#35313A]/60'}`} />
        </button>
        {item.category_detail && (
          <span
            className="absolute bottom-3 left-3 px-2.5 py-0.5 rounded-full text-[11px] font-medium text-[#35313A]"
            style={{ backgroundColor: item.category_detail.colour }}
          >
            {item.category_detail.name}
          </span>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className={`font-display text-lg font-semibold ${item.status === 'completed' ? 'line-through opacity-60' : ''}`}>
            {item.title}
          </h3>
        </div>
        {item.description && (
          <p className="text-xs text-[var(--text-muted)] mt-1.5 line-clamp-2">{item.description}</p>
        )}

        <div className="flex flex-wrap gap-1.5 mt-3">
          {item.tags_detail.map((t) => (
            <span key={t.id} className="text-[10px] px-2 py-0.5 rounded-full bg-black/5">
              #{t.name}
            </span>
          ))}
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-2 border-t border-black/5">
          <select
            value={item.status}
            onChange={(e) => onStatusChange(item, e.target.value as BucketListItem['status'])}
            className={`text-[11px] font-medium px-2.5 py-1 rounded-full cursor-pointer ${statusBadge}`}
          >
            <option value="pending">Pending</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>

          <div className="flex items-center gap-1">
            <button onClick={() => onDuplicate(item)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title="Duplicate">
              <Copy className="w-3.5 h-3.5 opacity-60" />
            </button>
            <button onClick={() => onEdit(item)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title="Edit">
              <Edit3 className="w-3.5 h-3.5 opacity-60" />
            </button>
            <button onClick={() => onArchiveToggle(item)} className="p-1.5 rounded-lg hover:bg-black/5 cursor-pointer" title={item.is_archived ? 'Restore' : 'Archive'}>
              {item.is_archived ? <RotateCcw className="w-3.5 h-3.5 opacity-60" /> : <Archive className="w-3.5 h-3.5 opacity-60" />}
            </button>
            <button onClick={() => onDelete(item)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer" title="Delete">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export const BucketListPage: React.FC = () => {
  const { showToast, celebrate } = useToast()
  const [bucketLists, setBucketLists] = useState<BucketList[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [items, setItems] = useState<BucketListItem[]>([])
  const [loading, setLoading] = useState(true)

  const [selectedListId, setSelectedListId] = useState<number | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [sortOrder, setSortOrder] = useState('sort_order')
  const [search, setSearch] = useState('')
  const [showArchived, setShowArchived] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  const [page, setPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  const [dreamModalOpen, setDreamModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<BucketListItem | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BucketListItem | null>(null)
  const [newListTitle, setNewListTitle] = useState('')
  const [creatingList, setCreatingList] = useState(false)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', String(page))
      params.set('is_archived', showArchived ? 'true' : 'false')
      if (selectedListId !== 'all') params.set('bucket_list', String(selectedListId))
      if (statusFilter) params.set('status', statusFilter)
      if (categoryFilter) params.set('category', categoryFilter)
      if (priorityFilter) params.set('priority', priorityFilter)
      if (search.trim()) params.set('search', search.trim())
      if (sortOrder) params.set('ordering', sortOrder)

      const [listsRes, catsRes, itemsRes] = await Promise.all([
        api.get<BucketList[]>('/bucketlists/lists/'),
        api.get<Category[]>('/bucketlists/categories/'),
        api.get<{ count: number; results: BucketListItem[] }>(`/bucketlists/items/?${params.toString()}`),
      ])
      setBucketLists(listsRes.data)
      setCategories(catsRes.data)
      setItems(itemsRes.data.results || [])
      setTotalCount(itemsRes.data.count || 0)
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load bucket list.'), 'error')
    } finally {
      setLoading(false)
    }
  }, [page, selectedListId, statusFilter, categoryFilter, priorityFilter, search, sortOrder, showArchived, showToast])

  useEffect(() => {
    fetchAll()
  }, [fetchAll])

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newListTitle.trim()) return
    setCreatingList(true)
    try {
      await api.post('/bucketlists/lists/', { title: newListTitle.trim() })
      setNewListTitle('')
      showToast('New bucket list created!', 'success')
      fetchAll()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    } finally {
      setCreatingList(false)
    }
  }

  const handleStatusChange = async (item: BucketListItem, newStatus: BucketListItem['status']) => {
    try {
      const res = await api.patch<BucketListItem>(`/bucketlists/items/${item.id}/`, { status: newStatus })
      setItems((prev) => prev.map((i) => (i.id === item.id ? res.data : i)))
      if (newStatus === 'completed' && item.status !== 'completed') {
        celebrate(`"${item.title}" completed!`)
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleToggleFav = async (item: BucketListItem) => {
    try {
      const res = await api.post<BucketListItem>(`/bucketlists/items/${item.id}/toggle_favourite/`)
      setItems((prev) => prev.map((i) => (i.id === item.id ? res.data : i)))
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleDuplicate = async (item: BucketListItem) => {
    try {
      await api.post(`/bucketlists/items/${item.id}/duplicate/`)
      showToast('Dream duplicated!', 'success')
      fetchAll()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleArchiveToggle = async (item: BucketListItem) => {
    try {
      await api.post(`/bucketlists/items/${item.id}/${item.is_archived ? 'restore' : 'archive'}/`)
      showToast(item.is_archived ? 'Dream restored!' : 'Dream archived.', 'info')
      fetchAll()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await api.delete(`/bucketlists/items/${deleteTarget.id}/`)
      showToast('Dream deleted.', 'info')
      setDeleteTarget(null)
      fetchAll()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((i) => i.id === active.id)
    const newIndex = items.findIndex((i) => i.id === over.id)
    const reordered = arrayMove(items, oldIndex, newIndex)
    setItems(reordered)
    try {
      await api.post('/bucketlists/items/reorder/', {
        ordered_ids: reordered.map((i) => i.id),
      })
    } catch {
      // ignore
    }
  }

  const handleCsvDownload = async () => {
    try {
      const res = await api.get('/bucketlists/items/export_csv/', { responseType: 'blob' })
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = 'little-bucket-list.csv'
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      showToast('Could not export CSV.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">My Bucket List</h1>
          <p className="text-sm text-[var(--text-muted)]">Collect, organize, and celebrate every dream.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => exportBucketListToPdf('My Little Bucket List', items)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] text-xs font-medium hover:bg-black/5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" /> Printable PDF
          </button>
          <button
            onClick={handleCsvDownload}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] text-xs font-medium hover:bg-black/5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            onClick={() => {
              setEditingItem(null)
              setDreamModalOpen(true)
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#35313A] text-[#FFF9F2] text-xs font-medium hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Dream
          </button>
        </div>
      </div>

      {/* Bucket List Tabs + Create New List */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedListId('all')}
          className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
            selectedListId === 'all' ? 'bg-[#35313A] text-white' : 'bg-[var(--bg-card)] border border-[var(--border-soft)]'
          }`}
        >
          All Dreams
        </button>
        {bucketLists.map((bl) => (
          <button
            key={bl.id}
            onClick={() => setSelectedListId(bl.id)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium cursor-pointer transition ${
              selectedListId === bl.id ? 'bg-[#F6DCE5] text-[#35313A]' : 'bg-[var(--bg-card)] border border-[var(--border-soft)]'
            }`}
          >
            {bl.title} ({bl.items_count})
          </button>
        ))}

        <form onSubmit={handleCreateList} className="flex items-center gap-1.5 ml-auto">
          <input
            type="text"
            value={newListTitle}
            onChange={(e) => setNewListTitle(e.target.value)}
            placeholder="+ New list name"
            className="px-3 py-1.5 rounded-full border border-[var(--border-soft)] bg-[var(--bg-card)] text-xs"
          />
          {newListTitle && (
            <button
              type="submit"
              disabled={creatingList}
              className="px-3 py-1.5 rounded-full bg-[#35313A] text-white text-xs cursor-pointer"
            >
              Create
            </button>
          )}
        </form>
      </div>

      {/* Filters & View Switcher */}
      <div className="luxury-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter dreams..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-page)] text-xs"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-page)] text-xs"
        >
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-page)] text-xs"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-page)] text-xs"
        >
          <option value="">All Priorities</option>
          <option value="dream">Top Dream</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
          className="px-3 py-2 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-page)] text-xs"
        >
          <option value="sort_order">Custom Order (Drag)</option>
          <option value="-created_at">Newest First</option>
          <option value="created_at">Oldest First</option>
          <option value="target_date">Target Date</option>
        </select>

        <button
          onClick={() => setShowArchived((v) => !v)}
          className={`px-3 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
            showArchived ? 'bg-[#E9E2F7] border-transparent text-[#35313A]' : 'border-[var(--border-soft)]'
          }`}
        >
          {showArchived ? 'Viewing Archived' : 'Archived'}
        </button>

        <div className="flex items-center border border-[var(--border-soft)] rounded-xl overflow-hidden">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 cursor-pointer ${viewMode === 'grid' ? 'bg-[#F6DCE5] text-[#35313A]' : ''}`}
            title="Card View"
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 cursor-pointer ${viewMode === 'list' ? 'bg-[#F6DCE5] text-[#35313A]' : ''}`}
            title="List View"
          >
            <List className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Items Grid / List */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-black/5" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title={showArchived ? 'No archived dreams' : 'Your bucket list is waiting'}
          description="Add your very first dream — big or small — and start turning wishes into memories."
          actionLabel="Add a Dream"
          onAction={() => {
            setEditingItem(null)
            setDreamModalOpen(true)
          }}
        />
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                  : 'space-y-3'
              }
            >
              {items.map((item) => (
                <SortableDreamCard
                  key={item.id}
                  item={item}
                  viewMode={viewMode}
                  onEdit={(it) => {
                    setEditingItem(it)
                    setDreamModalOpen(true)
                  }}
                  onDelete={setDeleteTarget}
                  onStatusChange={handleStatusChange}
                  onToggleFavourite={handleToggleFav}
                  onDuplicate={handleDuplicate}
                  onArchiveToggle={handleArchiveToggle}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {totalCount > 20 && (
        <div className="flex items-center justify-center gap-3 pt-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-4 py-2 rounded-full border border-[var(--border-soft)] text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            Previous
          </button>
          <span className="text-xs text-[var(--text-muted)]">
            Page {page} of {Math.ceil(totalCount / 20)}
          </span>
          <button
            disabled={page >= Math.ceil(totalCount / 20)}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 rounded-full border border-[var(--border-soft)] text-xs font-medium disabled:opacity-40 cursor-pointer"
          >
            Next
          </button>
        </div>
      )}

      <DreamFormModal
        open={dreamModalOpen}
        onClose={() => setDreamModalOpen(false)}
        onSaved={(_, wasCompletedNow) => {
          if (wasCompletedNow) celebrate()
          else showToast(editingItem ? 'Dream updated!' : 'Dream added!', 'success')
          fetchAll()
        }}
        initialItem={editingItem}
        bucketLists={bucketLists}
        categories={categories}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this dream?"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
