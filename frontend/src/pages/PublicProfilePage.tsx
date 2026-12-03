import React, { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MapPin, Sparkles } from 'lucide-react'
import { api } from '../api/client'
import { BrandLogo } from '../components/BrandLogo'
import type { Memory, SharedList } from '../types'

interface PublicProfileData {
  username: string
  display_name: string
  bio: string
  location: string
  interests: string[]
  completed_dreams_count: number
  avatar_display: string
  shared_lists: SharedList[]
  memories: Memory[]
}

export const PublicProfilePage: React.FC = () => {
  const { username } = useParams()
  const [profile, setProfile] = useState<PublicProfileData | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<PublicProfileData>(`/social/public/profile/${username}/`)
      .then((res) => setProfile(res.data))
      .catch(() => setError('This profile is private or does not exist.'))
  }, [username])

  return (
    <div className="min-h-screen bg-[#FFF9F2] text-[#35313A]">
      <header className="border-b border-black/5 bg-white/80">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link to="/">
            <BrandLogo size="sm" />
          </Link>
          <Link to="/register" className="px-4 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium">
            Join Little Bucket List
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-12">
        {error ? (
          <div className="luxury-card p-10 text-center">
            <h1 className="font-display text-2xl font-bold">{error}</h1>
          </div>
        ) : !profile ? (
          <div className="animate-pulse h-48 rounded-3xl bg-black/5" />
        ) : (
          <div className="space-y-8">
            <div className="luxury-card p-8 flex flex-col sm:flex-row items-center gap-6">
              <div className="w-24 h-24 rounded-full bg-[#F6DCE5] flex items-center justify-center text-3xl font-display font-bold overflow-hidden shrink-0">
                {profile.avatar_display ? (
                  <img src={profile.avatar_display} alt="" className="w-full h-full object-cover" />
                ) : (
                  profile.display_name[0].toUpperCase()
                )}
              </div>
              <div className="text-center sm:text-left">
                <h1 className="font-display text-3xl font-bold">{profile.display_name}</h1>
                <p className="text-xs text-[#6E6875]">@{profile.username}</p>
                {profile.bio && <p className="text-sm mt-2 max-w-xl">{profile.bio}</p>}
                <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-3 text-xs text-[#6E6875]">
                  {profile.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {profile.location}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[#9B4D6A] font-medium">
                    <Sparkles className="w-3.5 h-3.5" /> {profile.completed_dreams_count} Dreams Completed
                  </span>
                </div>
              </div>
            </div>

            {profile.shared_lists.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-semibold mb-4">Public Bucket Lists</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {profile.shared_lists.map((sl) => (
                    <Link
                      key={sl.id}
                      to={`/shared/${sl.share_token}`}
                      className="luxury-card p-5 hover:shadow-md transition"
                    >
                      <h3 className="font-display text-lg font-semibold">{sl.title_override || sl.bucket_list_title}</h3>
                      <p className="text-xs text-[#6E6875] mt-1">
                        {sl.items_count} dreams • {sl.completed_count} completed
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {profile.memories.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-semibold mb-4">Public Memories</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {profile.memories.map((m) => (
                    <div key={m.id} className="polaroid-card">
                      {m.photos[0]?.image_display && (
                        <img src={m.photos[0].image_display} alt={m.title} className="w-full h-44 object-cover rounded-md" />
                      )}
                      <p className="font-display font-semibold text-sm mt-3">{m.title}</p>
                      {m.caption && <p className="text-xs text-[#6E6875] mt-0.5">{m.caption}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
