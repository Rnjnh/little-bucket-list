import React from 'react'

export const BrandLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const sizes = {
    sm: { box: 'w-8 h-8', text: 'text-lg' },
    md: { box: 'w-9 h-9', text: 'text-xl' },
    lg: { box: 'w-11 h-11', text: 'text-2xl' },
  }[size]

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${sizes.box} rounded-2xl bg-gradient-to-br from-[#F6DCE5] via-[#E9E2F7] to-[#F8DDCB] flex items-center justify-center shadow-sm border border-white/70`}
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 text-[#35313A]" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 3l1.9 4.5L18.5 9l-4.6 1.5L12 15l-1.9-4.5L5.5 9l4.6-1.5L12 3z" fill="#FFF9F2" />
          <path d="M6 19.5c2-1.2 4-1.2 6 0s4 1.2 6 0" strokeLinecap="round" />
        </svg>
      </div>
      <span className={`font-display font-semibold tracking-tight ${sizes.text} text-[var(--text-primary)]`}>
        Little Bucket List
      </span>
    </div>
  )
}
