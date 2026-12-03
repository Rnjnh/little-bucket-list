import React from 'react'

interface EmptyStateProps {
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, actionLabel, onAction }) => {
  return (
    <div className="luxury-card p-10 text-center flex flex-col items-center justify-center">
      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#F6DCE5] via-[#FFF9F2] to-[#E9E2F7] flex items-center justify-center mb-4 border border-black/5">
        <svg viewBox="0 0 48 48" className="w-10 h-10 text-[#8A6D91]" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M24 8l3.5 8.5L36 20l-8.5 3.5L24 32l-3.5-8.5L12 20l8.5-3.5L24 8z" fill="#F6DCE5" />
          <circle cx="38" cy="11" r="2" fill="#DCE9DC" />
          <circle cx="11" cy="34" r="2.5" fill="#F8DDCB" />
        </svg>
      </div>
      <h3 className="font-display text-xl font-semibold">{title}</h3>
      <p className="text-sm text-[var(--text-muted)] max-w-md mt-1.5">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-5 px-5 py-2.5 rounded-full bg-[#35313A] text-[#FFF9F2] text-sm font-medium hover:opacity-90 transition cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
