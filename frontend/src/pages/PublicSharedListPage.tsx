import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { CheckCircle2, Flag, MapPin } from 'lucide-react'
import { api } from '../api/client'
import { BrandLogo } from '../components/BrandLogo'
import { useToast } from '../context/ToastContext'

interface PublicListData {
  title: string
  description: string
  owner: { username: string; display_name: string; avatar_display: string }
  items: Array<{
    id: number
    title: string
    description: string
    category_name: string | null
    category_colour: string
    status: string
    location: string
    cover_display: string
  }>
}

export const PublicSharedListPage: React.FC = () => {
  const { shareToken } = useParams()
  const { showToast } = useToast()
  const [data, setData] = useState<PublicListData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<PublicListData>(`/social/public/list/${shareToken}/`)
      .then((res) => setData(res.data))
      .catch(() => setError('This bucket list is private or does not exist.'))
  }, [shareToken])

  const handleReport = async () => {
    const reason = window.prompt('Please describe why you are reporting this public list:')
    if (!reason) return
    await api.post('/social/report/', { reason })
    showToast('Report submitted. Thank you.', 'info')
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] text-[#35313A]">
      <header className="border-b border-black/5 bg-white/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <Link to="/register" className="px-4 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium">
            Create Your Own
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {error ? (
          <div className="luxury-card p-10 text-center">
            <h1 className="font-display text-2xl font-bold">{error}</h1>
          </div>
        ) : !data ? (
          <div className="animate-pulse h-48 rounded-3xl bg-black/5" />
        ) : (
          <div className="space-y-8">
            <div className="luxury-card p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#F6DCE5]/50 to-[#E9E2F7]/50">
              <div>
                <p className="text-xs text-[#6E6875]">Curated by {data.owner.display_name}</p>
                <h1 className="font-display text-3xl font-bold mt-1">{data.title}</h1>
                {data.description && <p className="text-sm text-[#6E6875] mt-1">{data.description}</p>}
              </div>
              <button onClick={handleReport} className="inline-flex items-center gap-1 text-xs text-[#6E6875] hover:underline cursor-pointer">
                <Flag className="w-3.5 h-3.5" /> Report
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {data.items.map((item) => (
                <div key={item.id} className="luxury-card overflow-hidden flex flex-col">
                  {item.cover_display && <img src={item.cover_display} alt={item.title} className="h-44 w-full object-cover" />}
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold">{item.title}</h3>
                      {item.status === 'completed' && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                    </div>
                    {item.description && <p className="text-xs text-[#6E6875] mt-1.5">{item.description}</p>}
                    {item.location && (
                      <p className="text-[11px] text-[#6E6875] mt-auto pt-3 inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {item.location}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
