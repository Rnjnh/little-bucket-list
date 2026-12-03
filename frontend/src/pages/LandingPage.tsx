import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Compass,
  Heart,
  MapPin,
  Sparkles,
  Star,
} from 'lucide-react'
import { api, extractErrorMessage } from '../api/client'
import { BrandLogo } from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { Category, InspirationIdea } from '../types'

interface LandingData {
  faqs: Array<{ id: number; question: string; answer: string }>
  testimonials: Array<{ id: number; author_name: string; author_role: string; quote: string; rating: number }>
  categories: Category[]
  featured_ideas: InspirationIdea[]
}

const HOW_IT_WORKS = [
  { step: '01', title: 'Dream it.', desc: 'Capture sparks of wonder, big milestones, and tiny everyday joys.', bg: 'bg-[#F6DCE5]/60' },
  { step: '02', title: 'Add it to your list.', desc: 'Organize by category, target date, budget, and personal notes.', bg: 'bg-[#E9E2F7]/60' },
  { step: '03', title: 'Plan your adventure.', desc: 'Schedule dates on your calendar and build cozy travel itineraries.', bg: 'bg-[#DCE9DC]/60' },
  { step: '04', title: 'Make it happen.', desc: 'Follow your countdowns and celebrate every milestone unlocked.', bg: 'bg-[#F8DDCB]/60' },
  { step: '05', title: 'Save the memory.', desc: 'Preserve Polaroid-style photos and reflections in your journal.', bg: 'bg-[#F6DCE5]/50' },
]

export const LandingPage: React.FC = () => {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [data, setData] = useState<LandingData | null>(null)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const [email, setEmail] = useState('')
  const [subscribing, setSubscribing] = useState(false)
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null)

  useEffect(() => {
    api
      .get<LandingData>('/core/landing/')
      .then((res) => setData(res.data))
      .catch(() => {})
  }, [])

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setSubscribing(true)
    try {
      await api.post('/core/newsletter/', { email })
      showToast('Welcome to our little newsletter! ✨', 'success')
      setEmail('')
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not subscribe.'), 'error')
    } finally {
      setSubscribing(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FFF9F2] text-[#35313A]">
      {/* A. Navigation bar */}
      <header className="sticky top-0 z-40 bg-[#FFF9F2]/90 backdrop-blur-md border-b border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-18 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#35313A]/80">
            <a href="#home" className="hover:text-[#35313A] transition">Home</a>
            <a href="#explore" className="hover:text-[#35313A] transition">Explore</a>
            <a href="#categories" className="hover:text-[#35313A] transition">Categories</a>
            <a href="#how-it-works" className="hover:text-[#35313A] transition">How it works</a>
            <a href="#about" className="hover:text-[#35313A] transition">About</a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to="/app"
                className="px-5 py-2.5 rounded-full bg-[#35313A] text-[#FFF9F2] text-sm font-medium hover:opacity-90 transition"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium px-3 py-2 hover:opacity-75 transition">
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-5 py-2.5 rounded-full bg-[#35313A] text-[#FFF9F2] text-sm font-medium hover:opacity-90 transition shadow-sm"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* B. Hero Section */}
      <section id="home" className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-[#F6DCE5]/50 blur-3xl pointer-events-none" />
        <div className="absolute top-20 -right-24 w-96 h-96 rounded-full bg-[#E9E2F7]/60 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F6DCE5]/70 text-xs font-medium tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-[#9B5B78]" />
              Dream a little. Do a little. Remember it forever.
            </span>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.12] tracking-tight">
              Your dreams deserve a little space.
            </h1>

            <p className="text-base sm:text-lg text-[#6E6875] max-w-xl leading-relaxed">
              Create your own little world of dreams, adventures, goals and unforgettable memories.
              Part luxury digital planner, part personal scrapbook.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? '/app/bucket-list' : '/register'}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#35313A] text-[#FFF9F2] text-sm font-medium hover:opacity-90 transition shadow-md"
              >
                Start Your Bucket List
                <ArrowRight className="w-4 h-4" />
              </Link>
              <a
                href="#explore"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white border border-black/10 text-sm font-medium hover:bg-[#F6DCE5]/30 transition"
              >
                <Compass className="w-4 h-4 text-[#9B5B78]" />
                Explore Inspiration
              </a>
            </div>
          </motion.div>

          {/* Animated Scrapbook Illustration */}
          <div className="lg:col-span-6 relative min-h-[380px] sm:min-h-[430px] flex items-center justify-center">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-full max-w-md"
            >
              {/* Main Scrapbook Page */}
              <div className="rounded-3xl bg-white p-6 shadow-xl border border-black/5 relative">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-[#DCE9DC] text-[#35313A]">
                    2026 Bucket List
                  </span>
                  <Star className="w-4 h-4 text-[#C98CA7] fill-[#F6DCE5]" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="polaroid-card -rotate-2">
                    <img
                      src="https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&q=80"
                      alt="Paris"
                      className="w-full h-28 object-cover rounded-md"
                    />
                    <p className="font-display text-xs mt-2 text-center">Morning espresso in Paris</p>
                  </div>
                  <div className="polaroid-card rotate-2 mt-4">
                    <img
                      src="https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=400&q=80"
                      alt="Northern Lights"
                      className="w-full h-28 object-cover rounded-md"
                    />
                    <p className="font-display text-xs mt-2 text-center">Chase the Aurora</p>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5">
                  {[
                    { text: 'Watch a sunrise at the beach', done: true },
                    { text: 'Learn wheel-thrown pottery', done: false },
                    { text: 'Go on a solo trip to Kyoto', done: false },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#FFF9F2] border border-black/5"
                    >
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          item.done ? 'bg-[#DCE9DC]' : 'border border-black/20'
                        }`}
                      >
                        {item.done && <Check className="w-3 h-3 text-[#35313A]" />}
                      </div>
                      <span className={`text-xs ${item.done ? 'line-through opacity-60' : 'font-medium'}`}>
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Floating Sticker */}
              <motion.div
                animate={{ rotate: [-6, -2, -6] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:flex absolute -bottom-5 -left-6 px-4 py-2.5 rounded-2xl bg-[#F8DDCB] shadow-md border border-white items-center gap-2 text-xs font-medium"
              >
                <Camera className="w-4 h-4 text-[#8C5B4A]" />
                14 Memories Saved
              </motion.div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* C. Inspiration Section */}
      <section id="explore" className="py-20 bg-white/70 border-y border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs uppercase tracking-widest text-[#9B5B78] font-semibold">Curated Inspiration</span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">Little dreams to spark your list</h2>
            </div>
            <Link to={user ? '/app/explore' : '/register'} className="text-sm font-medium inline-flex items-center gap-1.5 hover:underline">
              Explore all ideas <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(data?.featured_ideas || []).map((idea) => (
              <motion.div
                key={idea.id}
                whileHover={{ y: -4 }}
                className="luxury-card overflow-hidden group flex flex-col"
              >
                <div className="h-52 overflow-hidden relative bg-[#F6DCE5]/30">
                  <img
                    src={idea.cover_display || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80'}
                    alt={idea.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                  />
                  {idea.category_detail && (
                    <span
                      className="absolute top-3 left-3 px-3 py-1 rounded-full text-[11px] font-medium text-[#35313A] shadow-xs"
                      style={{ backgroundColor: idea.category_detail.colour }}
                    >
                      {idea.category_detail.name}
                    </span>
                  )}
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-display text-xl font-semibold">{idea.title}</h3>
                  <p className="text-sm text-[#6E6875] mt-1.5 flex-1">{idea.description}</p>
                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-black/5 text-xs text-[#6E6875]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {idea.location || 'Anywhere'}
                    </span>
                    <Link
                      to={user ? '/app/explore' : '/register'}
                      className="font-medium text-[#9B4D6A] hover:underline inline-flex items-center gap-1"
                    >
                      <Heart className="w-3.5 h-3.5" /> Save Dream
                    </Link>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* D. How it works */}
      <section id="how-it-works" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs uppercase tracking-widest text-[#9B5B78] font-semibold">Gentle Workflow</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">How Little Bucket List works</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className={`rounded-3xl p-6 ${item.bg} border border-black/5`}>
                <span className="font-display text-2xl font-bold opacity-40">{item.step}</span>
                <h3 className="font-display text-lg font-semibold mt-3">{item.title}</h3>
                <p className="text-xs text-[#6E6875] mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* E. Category Showcase */}
      <section id="categories" className="py-20 bg-white/70 border-y border-black/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase tracking-widest text-[#9B5B78] font-semibold">12 Curated Chapters</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">Every corner of your life</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {(data?.categories || []).map((cat) => (
              <Link
                key={cat.id}
                to={user ? '/app/categories' : '/register'}
                className="luxury-card p-5 hover:shadow-md transition flex flex-col justify-between"
              >
                <div
                  className="w-10 h-10 rounded-2xl flex items-center justify-center mb-3"
                  style={{ backgroundColor: cat.colour }}
                >
                  <Sparkles className="w-4 h-4 text-[#35313A]" />
                </div>
                <div>
                  <h3 className="font-display font-semibold text-base">{cat.name}</h3>
                  <p className="text-xs text-[#6E6875] mt-1 line-clamp-2">{cat.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* F. Testimonials */}
      <section id="about" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs uppercase tracking-widest text-[#9B5B78] font-semibold">Loved by Dreamers</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-2">Stories from our community</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(data?.testimonials || []).map((t) => (
              <div key={t.id} className="luxury-card p-6 flex flex-col justify-between">
                <div>
                  <div className="flex gap-1 mb-3">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 text-[#D491A7] fill-[#F6DCE5]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#35313A] leading-relaxed italic">“{t.quote}”</p>
                </div>
                <div className="mt-5 pt-4 border-t border-black/5">
                  <p className="font-display font-semibold text-sm">{t.author_name}</p>
                  <p className="text-xs text-[#6E6875]">{t.author_role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* G. FAQ Section */}
      <section className="py-20 bg-white/70 border-t border-black/5">
        <div className="max-w-3xl mx-auto px-4 sm:px-8">
          <div className="text-center mb-10">
            <span className="text-xs uppercase tracking-widest text-[#9B5B78] font-semibold">Questions</span>
            <h2 className="font-display text-3xl font-bold mt-2">Frequently asked questions</h2>
          </div>

          <div className="space-y-3">
            {(data?.faqs || []).map((faq, idx) => (
              <div key={faq.id} className="luxury-card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between font-medium text-sm cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown className={`w-4 h-4 transition ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="px-6 pb-5 text-sm text-[#6E6875] leading-relaxed border-t border-black/5 pt-3">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* H. Newsletter Subscription */}
      <section className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-[#F6DCE5]/80 via-[#FFF9F2] to-[#E9E2F7]/80 p-8 sm:p-12 text-center border border-black/5 shadow-sm">
            <h2 className="font-display text-3xl font-bold">Monthly sparks of inspiration</h2>
            <p className="text-sm text-[#6E6875] max-w-md mx-auto mt-2">
              Receive seasonal bucket-list ideas, cozy travel prompts, and gentle reminders to celebrate life.
            </p>
            <form onSubmit={handleSubscribe} className="mt-6 flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 px-4 py-3 rounded-full bg-white border border-black/10 text-sm focus:outline-none"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="px-6 py-3 rounded-full bg-[#35313A] text-[#FFF9F2] text-sm font-medium hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {subscribing ? 'Joining...' : 'Subscribe'}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* I. Footer */}
      <footer className="border-t border-black/5 py-12 bg-white/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <BrandLogo size="sm" />
            <p className="text-xs text-[#6E6875] mt-2">
              Make room for the little dreams that make life big.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#6E6875]">
            <a href="#explore" className="hover:text-[#35313A]">Explore</a>
            <a href="#how-it-works" className="hover:text-[#35313A]">How it works</a>
            <button onClick={() => setPolicyModal('privacy')} className="hover:text-[#35313A] cursor-pointer">
              Privacy Policy
            </button>
            <button onClick={() => setPolicyModal('terms')} className="hover:text-[#35313A] cursor-pointer">
              Terms of Service
            </button>
            <Link to="/login" className="hover:text-[#35313A]">Login</Link>
          </div>
        </div>
      </footer>

      {policyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="luxury-card max-w-lg w-full p-6">
            <h3 className="font-display text-xl font-semibold">
              {policyModal === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
            </h3>
            <p className="text-sm text-[#6E6875] mt-3 leading-relaxed">
              {policyModal === 'privacy'
                ? 'Your bucket lists, travel plans, and memories are private to your account by default. We never sell your personal data, and you can export or permanently delete your account at any time from Settings.'
                : 'Little Bucket List is provided as a personal digital planner and memory journal. You retain full ownership of all content, photos, and notes you upload.'}
            </p>
            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setPolicyModal(null)}
                className="px-5 py-2 rounded-full bg-[#35313A] text-white text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
