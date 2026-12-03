import React, { useEffect, useState } from 'react'
import { Award, CheckCircle2, Lock } from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { ProgressRing } from '../components/ProgressRing'
import { useToast } from '../context/ToastContext'
import type { AchievementItem } from '../types'

export const AchievementsPage: React.FC = () => {
  const { showToast } = useToast()
  const [achievements, setAchievements] = useState<AchievementItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api
      .get<AchievementItem[]>('/bucketlists/achievements/')
      .then((res) => setAchievements(res.data))
      .catch((err) => showToast(extractErrorMessage(err), 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  const unlockedCount = achievements.filter((a) => a.is_unlocked).length

  return (
    <div className="space-y-6">
      <div className="luxury-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#F6DCE5]/50 via-[#FFF9F2] to-[#DCE9DC]/50">
        <div>
          <h1 className="font-display text-3xl font-bold">Achievements & Milestones</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            You have unlocked <strong>{unlockedCount}</strong> of <strong>{achievements.length}</strong> badges through real progress.
          </p>
        </div>
        <ProgressRing
          percentage={achievements.length ? Math.round((unlockedCount / achievements.length) * 100) : 0}
          size={92}
          label="Badges"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-black/5" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`luxury-card p-5 flex flex-col justify-between transition ${
                ach.is_unlocked ? 'ring-1 ring-[#C45C7E]/30' : 'opacity-80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: ach.is_unlocked ? ach.colour : 'rgba(0,0,0,0.06)' }}
                  >
                    {ach.is_unlocked ? (
                      <Award className="w-6 h-6 text-[#35313A]" />
                    ) : (
                      <Lock className="w-5 h-5 text-[var(--text-muted)]" />
                    )}
                  </div>
                  {ach.is_unlocked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#DCE9DC] text-[#2B593F]">
                      <CheckCircle2 className="w-3 h-3" /> Unlocked
                    </span>
                  )}
                </div>

                <h3 className="font-display text-lg font-semibold mt-4">{ach.title}</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">{ach.description}</p>
              </div>

              <div className="mt-5 pt-3 border-t border-black/5">
                <div className="flex justify-between text-[11px] mb-1.5">
                  <span>
                    Progress: {ach.progress_current} / {ach.progress_target}
                  </span>
                  <span className="font-semibold">{ach.progress_percentage}%</span>
                </div>
                <div className="h-2 rounded-full bg-black/5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${ach.progress_percentage}%`,
                      backgroundColor: ach.is_unlocked ? '#689F79' : '#C98CA7',
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
