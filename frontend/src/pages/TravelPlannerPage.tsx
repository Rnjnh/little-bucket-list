import React, { useEffect, useState } from 'react'
import { CheckCircle2, CheckSquare, MapPin, Plane, Plus, Square, Trash2, Upload } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { EmptyState } from '../components/EmptyState'
import { useToast } from '../context/ToastContext'
import type { TravelPlan } from '../types'

export const TravelPlannerPage: React.FC = () => {
  const { showToast } = useToast()
  const [plans, setPlans] = useState<TravelPlan[]>([])
  const [selectedPlan, setSelectedPlan] = useState<TravelPlan | null>(null)
  const [showCreate, setShowCreate] = useState(false)

  // New plan state
  const [title, setTitle] = useState('')
  const [destName, setDestName] = useState('')
  const [country, setCountry] = useState('')
  const [city, setCity] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [companions, setCompanions] = useState('')
  const [budget, setBudget] = useState('')
  const [accommodation, setAccommodation] = useState('')
  const [notes, setNotes] = useState('')

  // Sub-item states
  const [newActivity, setNewActivity] = useState('')
  const [newActivityDay, setNewActivityDay] = useState('1')
  const [newPackItem, setNewPackItem] = useState('')
  const [newDestStop, setNewDestStop] = useState('')

  const fetchPlans = async (keepId?: number) => {
    try {
      const res = await api.get<TravelPlan[]>('/planner/travel-plans/')
      setPlans(res.data)
      if (keepId) {
        const found = res.data.find((p) => p.id === keepId) || res.data[0] || null
        setSelectedPlan(found)
      } else if (!selectedPlan && res.data.length > 0) {
        setSelectedPlan(res.data[0])
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  useEffect(() => {
    fetchPlans()
  }, [])

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await api.post<TravelPlan>('/planner/travel-plans/', {
        title,
        destination_name: destName,
        country,
        city,
        start_date: startDate || null,
        end_date: endDate || null,
        companions,
        estimated_budget: budget || null,
        accommodation_details: accommodation,
        travel_notes: notes,
      })
      showToast('Travel plan created! ✈️', 'success')
      setShowCreate(false)
      setTitle('')
      setDestName('')
      fetchPlans(res.data.id)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPlan || !newActivity.trim()) return
    try {
      await api.post('/planner/travel-activities/', {
        travel_plan: selectedPlan.id,
        title: newActivity,
        day_number: Number(newActivityDay) || 1,
      })
      setNewActivity('')
      fetchPlans(selectedPlan.id)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleAddPacking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPlan || !newPackItem.trim()) return
    try {
      await api.post('/planner/travel-packing/', {
        travel_plan: selectedPlan.id,
        item_name: newPackItem,
        category: 'Essentials',
      })
      setNewPackItem('')
      fetchPlans(selectedPlan.id)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  const handleTogglePack = async (id: number, isPacked: boolean) => {
    if (!selectedPlan) return
    await api.patch(`/planner/travel-packing/${id}/`, { is_packed: !isPacked })
    fetchPlans(selectedPlan.id)
  }

  const handleAddDestination = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedPlan || !newDestStop.trim()) return
    await api.post('/planner/travel-destinations/', {
      travel_plan: selectedPlan.id,
      name: newDestStop,
    })
    setNewDestStop('')
    fetchPlans(selectedPlan.id)
  }

  const handleDeletePlan = async (id: number) => {
    await api.delete(`/planner/travel-plans/${id}/`)
    setSelectedPlan(null)
    showToast('Travel plan deleted.', 'info')
    fetchPlans()
  }

  const handleToggleActivity = async (id: number, isCompleted: boolean) => {
    if (!selectedPlan) return
    await api.patch(`/planner/travel-activities/${id}/`, { is_completed: !isCompleted })
    fetchPlans(selectedPlan.id)
  }

  const handleDeleteActivity = async (id: number) => {
    if (!selectedPlan) return
    await api.delete(`/planner/travel-activities/${id}/`)
    fetchPlans(selectedPlan.id)
  }

  const handleDeletePacking = async (id: number) => {
    if (!selectedPlan) return
    await api.delete(`/planner/travel-packing/${id}/`)
    fetchPlans(selectedPlan.id)
  }

  const handleUploadTravelPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedPlan) return
    const fd = new FormData()
    fd.append('travel_plan', String(selectedPlan.id))
    fd.append('image', file)
    try {
      await api.post('/planner/travel-photos/', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      showToast('Travel photo uploaded!', 'success')
      fetchPlans(selectedPlan.id)
    } catch (err) {
      showToast(extractErrorMessage(err), 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Travel Planner</h1>
          <p className="text-sm text-[var(--text-muted)]">Design itineraries, packing checklists, and multi-stop adventures.</p>
        </div>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" /> New Travel Plan
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreatePlan} className="luxury-card p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold">Plan a New Journey</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Trip Title *" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input required value={destName} onChange={(e) => setDestName(e.target.value)} placeholder="Destination Name *" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input value={companions} onChange={(e) => setCompanions(e.target.value)} placeholder="Companions (e.g., Solo, Best Friend)" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Estimated Budget ($)" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
            <input value={accommodation} onChange={(e) => setAccommodation(e.target.value)} placeholder="Accommodation details" className="px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          </div>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Travel notes..." rows={2} className="w-full px-3.5 py-2 rounded-xl border border-black/10 text-sm" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer">Create Trip</button>
          </div>
        </form>
      )}

      {plans.length === 0 ? (
        <EmptyState
          title="No travel plans yet"
          description="Create your first travel plan to organize destinations, packing lists, and daily itineraries."
          actionLabel="Create Travel Plan"
          onAction={() => setShowCreate(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Trip List */}
          <div className="lg:col-span-4 space-y-3">
            {plans.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPlan(p)}
                className={`w-full text-left luxury-card p-4 transition cursor-pointer ${
                  selectedPlan?.id === p.id ? 'ring-2 ring-[#C45C7E]' : 'hover:shadow-md'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#9B5B78] font-medium inline-flex items-center gap-1">
                    <Plane className="w-3.5 h-3.5" /> {p.country || p.destination_name}
                  </span>
                  {p.start_date && <span className="text-[11px] text-[var(--text-muted)]">{p.start_date}</span>}
                </div>
                <h3 className="font-display text-lg font-semibold mt-1">{p.title}</h3>
                <p className="text-xs text-[var(--text-muted)]">{p.destination_name}</p>
              </button>
            ))}
          </div>

          {/* Selected Trip Workspace */}
          {selectedPlan && (
            <div className="lg:col-span-8 space-y-6">
              <div className="luxury-card p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold">{selectedPlan.title}</h2>
                    <p className="text-sm text-[var(--text-muted)] flex items-center gap-2 mt-1">
                      <MapPin className="w-4 h-4 text-[#9B5B78]" />
                      {selectedPlan.destination_name} {selectedPlan.city ? `(${selectedPlan.city}, ${selectedPlan.country})` : ''}
                    </p>
                  </div>
                  <button onClick={() => handleDeletePlan(selectedPlan.id)} className="p-2 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 text-xs">
                  <div className="p-3 rounded-xl bg-[var(--bg-page)]">
                    <span className="text-[var(--text-muted)] block">Dates</span>
                    <strong>{selectedPlan.start_date || 'TBD'} → {selectedPlan.end_date || 'TBD'}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-page)]">
                    <span className="text-[var(--text-muted)] block">Companions</span>
                    <strong>{selectedPlan.companions || 'Solo'}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-page)]">
                    <span className="text-[var(--text-muted)] block">Budget</span>
                    <strong>{selectedPlan.estimated_budget ? `$${selectedPlan.estimated_budget}` : 'Flexible'}</strong>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-page)]">
                    <span className="text-[var(--text-muted)] block">Stay</span>
                    <strong className="truncate block">{selectedPlan.accommodation_details || 'Not set'}</strong>
                  </div>
                </div>

                {/* Map Integration Placeholder (OpenStreetMap / Google Maps ready) */}
                <div className="mt-5 rounded-2xl border border-dashed border-black/15 bg-gradient-to-br from-[#DCE9DC]/30 to-[#E9E2F7]/30 p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold">Interactive Map Ready</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {selectedPlan.latitude && selectedPlan.longitude
                        ? `Pinned at ${selectedPlan.latitude.toFixed(3)}, ${selectedPlan.longitude.toFixed(3)} (OpenStreetMap / Google Maps API ready)`
                        : `Destination: ${selectedPlan.destination_name} — Connect Google Maps API or OpenStreetMap tiles here.`}
                    </p>
                  </div>
                  <MapPin className="w-6 h-6 text-[#5A8F69]" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Itinerary */}
                <div className="luxury-card p-5 space-y-3">
                  <h3 className="font-display text-lg font-semibold">Itinerary</h3>
                  <form onSubmit={handleAddActivity} className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      value={newActivityDay}
                      onChange={(e) => setNewActivityDay(e.target.value)}
                      className="w-14 px-2 py-1.5 rounded-xl border border-black/10 text-xs"
                      title="Day"
                    />
                    <input
                      value={newActivity}
                      onChange={(e) => setNewActivity(e.target.value)}
                      placeholder="Add activity..."
                      className="flex-1 px-3 py-1.5 rounded-xl border border-black/10 text-xs"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#35313A] text-white text-xs cursor-pointer">
                      Add
                    </button>
                  </form>
                  <div className="space-y-2">
                    {selectedPlan.activities.map((a) => (
                      <div key={a.id} className="p-2.5 rounded-xl bg-[var(--bg-page)] text-xs flex items-center justify-between gap-2">
                        <button onClick={() => handleToggleActivity(a.id, a.is_completed)} className="flex items-center gap-2 text-left cursor-pointer">
                          <CheckCircle2 className={`w-4 h-4 shrink-0 ${a.is_completed ? 'text-emerald-600' : 'opacity-30'}`} />
                          <span className={a.is_completed ? 'line-through opacity-50' : ''}>
                            <strong>Day {a.day_number}:</strong> {a.title}
                          </span>
                        </button>
                        <button onClick={() => handleDeleteActivity(a.id)} className="text-rose-500 opacity-70 hover:opacity-100 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Packing Checklist */}
                <div className="luxury-card p-5 space-y-3">
                  <h3 className="font-display text-lg font-semibold">Packing Checklist</h3>
                  <form onSubmit={handleAddPacking} className="flex gap-2">
                    <input
                      value={newPackItem}
                      onChange={(e) => setNewPackItem(e.target.value)}
                      placeholder="Add item to pack..."
                      className="flex-1 px-3 py-1.5 rounded-xl border border-black/10 text-xs"
                    />
                    <button type="submit" className="px-3 py-1.5 rounded-xl bg-[#35313A] text-white text-xs cursor-pointer">
                      Add
                    </button>
                  </form>
                  <div className="space-y-2">
                    {selectedPlan.packing_items.map((pk) => (
                      <div key={pk.id} className="flex items-center justify-between p-2 rounded-xl hover:bg-black/5 text-xs">
                        <button
                          onClick={() => handleTogglePack(pk.id, pk.is_packed)}
                          className="flex items-center gap-2 text-left cursor-pointer"
                        >
                          {pk.is_packed ? <CheckSquare className="w-4 h-4 text-emerald-600" /> : <Square className="w-4 h-4 opacity-40" />}
                          <span className={pk.is_packed ? 'line-through opacity-50' : ''}>{pk.item_name}</span>
                        </button>
                        <button onClick={() => handleDeletePacking(pk.id)} className="text-rose-500 opacity-60 hover:opacity-100 cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Multi-Destination Stops */}
              <div className="luxury-card p-5 space-y-3">
                <h3 className="font-display text-lg font-semibold">Places & Stops</h3>
                <form onSubmit={handleAddDestination} className="flex gap-2 max-w-md">
                  <input
                    value={newDestStop}
                    onChange={(e) => setNewDestStop(e.target.value)}
                    placeholder="Add a stop or landmark..."
                    className="flex-1 px-3 py-1.5 rounded-xl border border-black/10 text-xs"
                  />
                  <button type="submit" className="px-4 py-1.5 rounded-xl bg-[#35313A] text-white text-xs cursor-pointer">
                    Add Stop
                  </button>
                </form>
                <div className="flex flex-wrap gap-2">
                  {selectedPlan.destinations.map((d) => (
                    <span key={d.id} className="px-3 py-1.5 rounded-full bg-[#DCE9DC]/60 text-xs font-medium">
                      {d.name}
                    </span>
                  ))}
                </div>
              </div>

              {/* Travel Photos */}
              <div className="luxury-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-semibold">Travel Photos</h3>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-black/15 text-xs font-medium cursor-pointer hover:bg-black/5">
                    <Upload className="w-3.5 h-3.5" /> Upload Photo
                    <input type="file" accept="image/*" className="hidden" onChange={handleUploadTravelPhoto} />
                  </label>
                </div>
                {selectedPlan.photos.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No travel photos uploaded yet.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {selectedPlan.photos.map((ph) => (
                      <img key={ph.id} src={ph.image_display} alt={ph.caption} className="h-28 w-full object-cover rounded-xl" />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
