import React, { useCallback, useEffect, useState } from 'react'
import { Calendar as CalendarIcon, CheckCircle2, ChevronLeft, ChevronRight, Clock, MapPin, Plus, Trash2 } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { useToast } from '../context/ToastContext'
import type { BucketListItem, CalendarEvent, Category } from '../types'

export const PlannerCalendarPage: React.FC = () => {
  const { showToast } = useToast()
  const [view, setView] = useState<'month' | 'week' | 'day'>('month')
  const [currentDate, setCurrentDate] = useState(new Date())
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [targetItems, setTargetItems] = useState<BucketListItem[]>([])
  const [upcoming, setUpcoming] = useState<BucketListItem[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [allItems, setAllItems] = useState<BucketListItem[]>([])
  const [categoryFilter, setCategoryFilter] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [startDatetime, setStartDatetime] = useState('')
  const [location, setLocation] = useState('')
  const [linkedItem, setLinkedItem] = useState('')
  const [selectedCat, setSelectedCat] = useState('')
  const [reminder, setReminder] = useState('60')

  const fetchFeed = useCallback(async () => {
    try {
      const q = categoryFilter ? `?category=${categoryFilter}` : ''
      const [feedRes, catsRes, itemsRes] = await Promise.all([
        api.get(`/planner/calendar-feed/${q}`),
        api.get<Category[]>('/bucketlists/categories/'),
        api.get<{ results: BucketListItem[] }>('/bucketlists/items/?is_archived=false'),
      ])
      setEvents(feedRes.data.events || [])
      setTargetItems(feedRes.data.target_date_items || [])
      setUpcoming(feedRes.data.upcoming_deadlines || [])
      setCategories(catsRes.data)
      setAllItems(itemsRes.data.results || [])
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }, [categoryFilter, showToast])

  useEffect(() => {
    fetchFeed()
  }, [fetchFeed])

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !startDatetime) return
    try {
      await api.post('/planner/events/', {
        title,
        start_datetime: new Date(startDatetime).toISOString(),
        location,
        bucket_list_item: linkedItem ? Number(linkedItem) : null,
        category: selectedCat ? Number(selectedCat) : null,
        reminder_minutes_before: reminder ? Number(reminder) : null,
      })
      showToast('Activity scheduled!', 'success')
      setTitle('')
      setStartDatetime('')
      setLocation('')
      setShowForm(false)
      fetchFeed()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleToggleComplete = async (ev: CalendarEvent) => {
    try {
      await api.patch(`/planner/events/${ev.id}/`, { is_completed: !ev.is_completed })
      fetchFeed()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleReschedule = async (ev: CalendarEvent, newDateStr: string) => {
    if (!newDateStr) return
    try {
      await api.patch(`/planner/events/${ev.id}/`, { start_datetime: new Date(newDateStr).toISOString() })
      showToast('Activity rescheduled!', 'success')
      fetchFeed()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/planner/events/${id}/`)
      fetchFeed()
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()

  const navigatePeriod = (dir: number) => {
    const next = new Date(currentDate)
    if (view === 'month') next.setMonth(next.getMonth() + dir)
    else if (view === 'week') next.setDate(next.getDate() + dir * 7)
    else next.setDate(next.getDate() + dir)
    setCurrentDate(next)
  }

  const getItemsForDay = (dStr: string) => {
    const dayEvents = events.filter((e) => e.start_datetime.slice(0, 10) === dStr)
    const dayTargets = targetItems.filter((i) => i.target_date === dStr)
    return { dayEvents, dayTargets }
  }

  const formatYMD = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

  const weekStart = new Date(currentDate)
  weekStart.setDate(currentDate.getDate() - currentDate.getDay())
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart)
    d.setDate(weekStart.getDate() + i)
    return d
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Planner & Calendar</h1>
          <p className="text-sm text-[var(--text-muted)]">Schedule adventures, track target dates, and stay inspired.</p>
        </div>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Schedule Activity
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreateEvent} className="luxury-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Schedule a Bucket-List Activity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Activity title"
              className="px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            />
            <input
              required
              type="datetime-local"
              value={startDatetime}
              onChange={(e) => setStartDatetime(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            />
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location"
              className="px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            />
            <select
              value={linkedItem}
              onChange={(e) => setLinkedItem(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            >
              <option value="">Link to Bucket-List Dream (optional)</option>
              {allItems.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.title}
                </option>
              ))}
            </select>
            <select
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            >
              <option value="">Category (optional)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={reminder}
              onChange={(e) => setReminder(e.target.value)}
              className="px-3.5 py-2.5 rounded-xl border border-black/10 text-sm"
            >
              <option value="15">Remind 15 mins before</option>
              <option value="60">Remind 1 hour before</option>
              <option value="1440">Remind 1 day before</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-xs">
              Cancel
            </button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer">
              Save to Calendar
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar Main */}
        <div className="lg:col-span-3 luxury-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button onClick={() => navigatePeriod(-1)} className="p-2 rounded-xl hover:bg-black/5 cursor-pointer">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <h2 className="font-display text-xl font-semibold">
                {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <button onClick={() => navigatePeriod(1)} className="p-2 rounded-xl hover:bg-black/5 cursor-pointer">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-soft)] text-xs"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {(['month', 'week', 'day'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize cursor-pointer ${
                    view === v ? 'bg-[#35313A] text-white' : 'border border-[var(--border-soft)]'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {view === 'month' && (
            <div className="grid grid-cols-7 gap-1.5">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="text-center text-[11px] font-semibold text-[var(--text-muted)] py-1">
                  {d}
                </div>
              ))}
              {Array.from({ length: firstDay }).map((_, idx) => (
                <div key={`empty-${idx}`} className="min-h-[84px] rounded-xl bg-black/[0.02]" />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => {
                const dayNum = i + 1
                const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
                const { dayEvents, dayTargets } = getItemsForDay(dStr)
                return (
                  <div key={dayNum} className="min-h-[84px] p-1.5 rounded-xl border border-[var(--border-soft)] bg-[var(--bg-page)]/60">
                    <span className="text-xs font-semibold">{dayNum}</span>
                    <div className="space-y-1 mt-1">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[10px] px-1.5 py-0.5 rounded bg-[#E9E2F7] text-[#35313A] truncate ${
                            ev.is_completed ? 'line-through opacity-50' : ''
                          }`}
                          title={ev.title}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayTargets.map((t) => (
                        <div
                          key={`t-${t.id}`}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#F6DCE5] text-[#35313A] truncate"
                          title={`Target: ${t.title}`}
                        >
                          ★ {t.title}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {view === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((d) => {
                const dStr = formatYMD(d)
                const { dayEvents, dayTargets } = getItemsForDay(dStr)
                return (
                  <div key={dStr} className="min-h-[180px] p-2.5 rounded-2xl border border-[var(--border-soft)] bg-[var(--bg-page)]/60">
                    <p className="text-xs font-semibold mb-2">
                      {d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}
                    </p>
                    <div className="space-y-1.5">
                      {dayEvents.map((ev) => (
                        <div key={ev.id} className="p-1.5 rounded-lg bg-[#E9E2F7] text-[11px] text-[#35313A]">
                          {ev.title}
                        </div>
                      ))}
                      {dayTargets.map((t) => (
                        <div key={t.id} className="p-1.5 rounded-lg bg-[#F6DCE5] text-[11px] text-[#35313A]">
                          ★ {t.title}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {view === 'day' && (
            <div className="space-y-3">
              <h3 className="font-display text-lg font-semibold">
                {currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </h3>
              {(() => {
                const { dayEvents, dayTargets } = getItemsForDay(formatYMD(currentDate))
                if (dayEvents.length === 0 && dayTargets.length === 0) {
                  return <p className="text-xs text-[var(--text-muted)] py-6">No activities or target dates on this day.</p>
                }
                return (
                  <div className="space-y-2">
                    {dayEvents.map((ev) => (
                      <div key={ev.id} className="p-3 rounded-xl bg-[#E9E2F7]/50 flex items-center justify-between">
                        <div>
                          <p className={`text-sm font-medium ${ev.is_completed ? 'line-through opacity-60' : ''}`}>{ev.title}</p>
                          <p className="text-xs text-[var(--text-muted)]">{ev.location}</p>
                        </div>
                        <button onClick={() => handleToggleComplete(ev)} className="text-xs underline cursor-pointer">
                          {ev.is_completed ? 'Undo' : 'Complete'}
                        </button>
                      </div>
                    ))}
                    {dayTargets.map((t) => (
                      <div key={t.id} className="p-3 rounded-xl bg-[#F6DCE5]/50">
                        <p className="text-sm font-medium">★ Target Date: {t.title}</p>
                      </div>
                    ))}
                  </div>
                )
              })()}
            </div>
          )}
        </div>

        {/* Sidebar: Scheduled Activities & Deadlines */}
        <div className="space-y-6">
          <div className="luxury-card p-5">
            <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#9B5B78]" /> Scheduled
            </h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {events.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No scheduled activities yet.</p>
              ) : (
                events.map((ev) => (
                  <div key={ev.id} className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-soft)] space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <button onClick={() => handleToggleComplete(ev)} className="flex items-center gap-2 text-left cursor-pointer">
                        <CheckCircle2 className={`w-4 h-4 shrink-0 ${ev.is_completed ? 'text-emerald-600' : 'opacity-30'}`} />
                        <span className={`text-xs font-medium ${ev.is_completed ? 'line-through opacity-50' : ''}`}>
                          {ev.title}
                        </span>
                      </button>
                      <button onClick={() => handleDelete(ev.id)} className="text-rose-500 opacity-70 hover:opacity-100 cursor-pointer">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                      <span>{new Date(ev.start_datetime).toLocaleDateString()}</span>
                      <input
                        type="date"
                        title="Reschedule"
                        onChange={(e) => handleReschedule(ev, e.target.value)}
                        className="bg-transparent text-[10px] border border-black/10 rounded px-1"
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="luxury-card p-5">
            <h3 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-[#7B679E]" /> Upcoming Deadlines
            </h3>
            <div className="space-y-2">
              {upcoming.map((u) => (
                <div key={u.id} className="p-2.5 rounded-xl bg-[#F8DDCB]/40 text-xs">
                  <p className="font-medium">{u.title}</p>
                  <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-2 mt-0.5">
                    <span>{u.target_date}</span>
                    {u.location && (
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin className="w-3 h-3" /> {u.location}
                      </span>
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
