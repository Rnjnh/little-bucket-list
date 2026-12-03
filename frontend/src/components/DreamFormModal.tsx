import React, { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { AnimatePresence, motion } from 'framer-motion'
import { Upload, X } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import type { BucketList, BucketListItem, Category } from '../types'

const dreamSchema = z.object({
  title: z.string().min(2, 'Please enter a dream title').max(200),
  description: z.string().optional(),
  bucket_list: z.coerce.number().min(1, 'Select a bucket list'),
  category: z.preprocess((v) => (v === '' || v === null || v === undefined ? null : Number(v)), z.number().nullable().optional()),
  status: z.enum(['pending', 'in_progress', 'completed']),
  priority: z.enum(['low', 'medium', 'high', 'dream']),
  target_date: z.string().optional(),
  location: z.string().optional(),
  estimated_budget: z.string().optional(),
  actual_expenditure: z.string().optional(),
  personal_notes: z.string().optional(),
  cover_image_url: z.string().optional(),
  tags_text: z.string().optional(),
})

type DreamFormValues = z.infer<typeof dreamSchema>

interface DreamFormModalProps {
  open: boolean
  onClose: () => void
  onSaved: (item: BucketListItem, wasCompletedNow: boolean) => void
  initialItem?: BucketListItem | null
  bucketLists: BucketList[]
  categories: Category[]
}

export const DreamFormModal: React.FC<DreamFormModalProps> = ({
  open,
  onClose,
  onSaved,
  initialItem,
  bucketLists,
  categories,
}) => {
  const { showToast } = useToast()
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DreamFormValues>({
    resolver: zodResolver(dreamSchema) as never,
  })

  useEffect(() => {
    if (open) {
      setImageFile(null)
      reset({
        title: initialItem?.title || '',
        description: initialItem?.description || '',
        bucket_list: initialItem?.bucket_list || bucketLists[0]?.id || 0,
        category: initialItem?.category || undefined,
        status: initialItem?.status || 'pending',
        priority: initialItem?.priority || 'medium',
        target_date: initialItem?.target_date || '',
        location: initialItem?.location || '',
        estimated_budget: initialItem?.estimated_budget || '',
        actual_expenditure: initialItem?.actual_expenditure || '',
        personal_notes: initialItem?.personal_notes || '',
        cover_image_url: initialItem?.cover_image_url || '',
        tags_text: initialItem?.tags_detail?.map((t) => t.name).join(', ') || '',
      })
    }
  }, [open, initialItem, bucketLists, reset])

  const onSubmit = async (values: DreamFormValues) => {
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', values.title)
      formData.append('description', values.description || '')
      formData.append('bucket_list', String(values.bucket_list))
      if (values.category) formData.append('category', String(values.category))
      formData.append('status', values.status)
      formData.append('priority', values.priority)
      if (values.target_date) formData.append('target_date', values.target_date)
      formData.append('location', values.location || '')
      if (values.estimated_budget) formData.append('estimated_budget', values.estimated_budget)
      if (values.actual_expenditure) formData.append('actual_expenditure', values.actual_expenditure)
      formData.append('personal_notes', values.personal_notes || '')
      if (values.cover_image_url) formData.append('cover_image_url', values.cover_image_url)
      if (imageFile) formData.append('cover_image', imageFile)

      const tagsArray = (values.tags_text || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
      tagsArray.forEach((tag) => formData.append('tags_list', tag))

      const headers = { 'Content-Type': 'multipart/form-data' }
      const res = initialItem
        ? await api.patch<BucketListItem>(`/bucketlists/items/${initialItem.id}/`, formData, { headers })
        : await api.post<BucketListItem>('/bucketlists/items/', formData, { headers })

      const wasCompletedNow = values.status === 'completed' && initialItem?.status !== 'completed'
      onSaved(res.data, wasCompletedNow)
      onClose()
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not save dream.'), 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            className="luxury-card w-full max-w-2xl p-6 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-4 border-b border-black/10">
              <div>
                <h2 className="font-display text-2xl font-semibold">
                  {initialItem ? 'Edit Your Dream' : 'Add a Little Dream'}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">Capture the details, date, and inspiration.</p>
              </div>
              <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-5">
              <div>
                <label className="block text-xs font-medium mb-1">Dream Title *</label>
                <input
                  {...register('title')}
                  placeholder="e.g., Watch the Northern Lights in Tromso"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm focus:outline-none focus:ring-2 focus:ring-[#F6DCE5]"
                />
                {errors.title && <p className="text-xs text-rose-500 mt-1">{errors.title.message}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Bucket List</label>
                  <select
                    {...register('bucket_list')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  >
                    {bucketLists.map((bl) => (
                      <option key={bl.id} value={bl.id}>
                        {bl.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Category</label>
                  <select
                    {...register('category')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  >
                    <option value="">Select category</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Status</label>
                  <select
                    {...register('status')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Priority</label>
                  <select
                    {...register('priority')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="dream">Top Dream</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Target Date</label>
                  <input
                    type="date"
                    {...register('target_date')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Location</label>
                  <input
                    {...register('location')}
                    placeholder="City or Place"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Estimated Budget ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('estimated_budget')}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Actual Spent ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    {...register('actual_expenditure')}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Description</label>
                <textarea
                  rows={2}
                  {...register('description')}
                  placeholder="Why does this dream matter to you?"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Personal Notes</label>
                <textarea
                  rows={2}
                  {...register('personal_notes')}
                  placeholder="Ideas, links, or little steps to make it happen..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Tags (comma separated)</label>
                  <input
                    {...register('tags_text')}
                    placeholder="winter, solo, creative"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Cover Image URL</label>
                  <input
                    {...register('cover_image_url')}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-black/10 bg-[var(--bg-page)] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Or Upload Reference Photo</label>
                <label className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-black/20 cursor-pointer hover:bg-black/5 text-sm">
                  <Upload className="w-4 h-4 text-[var(--text-muted)]" />
                  <span>{imageFile ? imageFile.name : 'Choose an image (JPG, PNG, WEBP up to 5MB)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-black/10">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-sm font-medium border border-black/10 hover:bg-black/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2 rounded-xl text-sm font-medium bg-[#35313A] text-[#FFF9F2] hover:opacity-90 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Saving...' : initialItem ? 'Save Changes' : 'Add Dream'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
