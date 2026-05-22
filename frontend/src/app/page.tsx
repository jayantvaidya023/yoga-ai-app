'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Zap, Eye, BarChart3, Shield, ArrowRight, Play,
  CheckCircle, Star, ChevronDown, Activity
} from 'lucide-react'

const features = [
  { icon: <Eye size={22} />,      title: 'Real-Time Detection',   desc: 'Webcam-based asana recognition with instant feedback at 8–12 FPS.' },
  { icon: <BarChart3 size={22} />, title: 'Pose Scoring',          desc: 'Algorithmic scoring 0–100 with grade and detailed correction report.' },
  { icon: <Zap size={22} />,       title: 'Instant Corrections',   desc: 'Mistakes surface in real time — fix form before bad habits set in.' },
  { icon: <Activity size={22} />,  title: 'Session History',       desc: 'Every session logged locally. Track progress over time.' },
  { icon: <Shield size={22} />,    title: 'Privacy First',         desc: 'Everything runs on your own machine. No cloud required.' },
  { icon: <Play size={22} />,      title: 'Video Analysis',        desc: 'Upload recorded video — get full report card with annotated output.' },
]

const asanas = ['Tadasana', 'Vrikshasana', 'Trikonasana', 'Bhujangasana', 'Sukhasana', 'Dhanurasana', 'Shavasana', 'Paschimottanasana']

const testimonials = [
  { name: 'Priya S.',     role: 'Yoga Teacher',   text: 'This is exactly the tool my students needed. Real corrections, real time.' },
  { name: 'Marco R.',     role: 'Fitness Coach',   text: 'Integrating this into my training program was seamless. The scoring is spot on.' },
  { name: 'Anika T.',     role: 'Home Practitioner', text: 'I finally know what I\'m doing wrong. My posture improved in a week.' },
]

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { duration: 0.7, delay, ease: [0.4, 0, 0.2, 1] },
})

export default function LandingPage() {
  return (
    <div className="relative overflow-x-hidden">
      {/* ── Nav ── */}
      <nav className="fixed top-0 inset-x-0 z-50 flex items-center justify-between px-6 py-4 glass border-b border-[var(--border)]">
        <span className="font-display text-xl font-bold gradient-text">YogaAI</span>
        <div className="flex gap-6 text-sm text-[var(--text-dim)]">
          <a href="#features" className="hover:text-[var(--jade)] transition-colors">Features</a>
          <a href="#asanas"   className="hover:text-[var(--jade)] transition-colors">Asanas</a>
          <a href="#pricing"  className="hover:text-[var(--jade)] transition-colors">Pricing</a>
        </div>
        <Link href="/app"
          className="px-4 py-2 rounded-lg bg-[var(--jade)] text-[var(--bg)] text-sm font-semibold hover:brightness-110 transition-all glow-jade">
          Launch App
        </Link>
      </nav>

      {/* ── Hero ── */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 pt-24 pb-16">
        {/* Background circles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(21,185,116,0.12) 0%, transparent 70%)' }} />
          <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(245,158,11,0.07) 0%, transparent 70%)' }} />
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8 }}>
          <span className="inline-block px-3 py-1 rounded-full border border-[var(--jade)] text-[var(--jade)] text-xs font-mono mb-6 tracking-widest uppercase">
            Powered by YOLOv8 Pose · 2026
          </span>
          <h1 className="font-display text-5xl md:text-7xl font-bold leading-tight mb-6">
            <span className="gradient-text">Perfect Asana.</span><br />
            <span className="text-[var(--text)]">Every Time.</span>
          </h1>
          <p className="text-[var(--text-dim)] text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Real-time AI coaching that watches your pose, scores your form, and guides your corrections — live, in the browser.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/app"
              className="group flex items-center gap-2 px-8 py-4 rounded-xl bg-[var(--jade)] text-[var(--bg)] font-semibold text-lg hover:brightness-110 transition-all glow-jade">
              Start Practicing
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </Link>
            <a href="#features"
              className="flex items-center gap-2 px-8 py-4 rounded-xl border border-[var(--border)] text-[var(--text-dim)] font-semibold hover:border-[var(--jade)] hover:text-[var(--jade)] transition-all">
              See How It Works
              <ChevronDown size={18} />
            </a>
          </div>
        </motion.div>

        {/* Animated score preview */}
        <motion.div
          className="mt-20 glass p-6 rounded-2xl glow-jade max-w-sm mx-auto"
          initial={{ opacity: 0, y: 60 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.4 }}>
          <div className="flex items-center gap-4">
            <ScoreRingPreview score={87} />
            <div className="text-left">
              <p className="text-xs text-[var(--text-muted)] font-mono uppercase tracking-wider mb-1">Detected Pose</p>
              <p className="font-display text-xl font-bold text-[var(--jade)]">Tadasana</p>
              <p className="text-sm text-[var(--text-dim)] mt-1">Grade: <span className="text-[var(--jade)] font-bold">A</span></p>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {['Lower your left shoulder', 'Engage your core'].map((m, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-amber-400">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                {m}
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24 px-4 max-w-6xl mx-auto">
        <motion.div className="text-center mb-16" {...fade()}>
          <h2 className="font-display text-4xl font-bold gradient-text mb-4">Everything Your Practice Needs</h2>
          <p className="text-[var(--text-dim)] text-lg max-w-xl mx-auto">From live webcam coaching to detailed video breakdowns.</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div key={i} className="glass p-6 hover:glow-jade transition-all duration-300 group" {...fade(i * 0.08)}>
              <div className="w-10 h-10 rounded-lg bg-[var(--jade-glow)] flex items-center justify-center text-[var(--jade)] mb-4 group-hover:scale-110 transition-transform">
                {f.icon}
              </div>
              <h3 className="font-semibold text-[var(--text)] mb-2">{f.title}</h3>
              <p className="text-sm text-[var(--text-dim)] leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Asanas Ticker ── */}
      <section id="asanas" className="py-12 overflow-hidden border-y border-[var(--border)]">
        <div className="flex animate-[scroll_20s_linear_infinite] gap-8">
          {[...asanas, ...asanas].map((a, i) => (
            <span key={i} className="whitespace-nowrap font-display text-2xl font-bold text-[var(--surface2)] hover:text-[var(--jade)] transition-colors cursor-default px-4">
              {a}
            </span>
          ))}
        </div>
        <style jsx>{`
          @keyframes scroll {
            from { transform: translateX(0) }
            to   { transform: translateX(-50%) }
          }
        `}</style>
      </section>

      {/* ── How it works ── */}
      <section className="py-24 px-4 max-w-4xl mx-auto">
        <motion.div className="text-center mb-16" {...fade()}>
          <h2 className="font-display text-4xl font-bold gradient-text mb-4">How It Works</h2>
        </motion.div>
        <div className="space-y-6">
          {[
            { n: '01', title: 'Open Live Coach',    desc: 'Allow webcam access. The AI immediately starts detecting your pose.' },
            { n: '02', title: 'Hold Your Asana',    desc: 'Your pose is classified, scored, and mistakes highlighted in real time.' },
            { n: '03', title: 'Fix & Improve',      desc: 'Follow the step-by-step guide. The score ring updates as you adjust.' },
            { n: '04', title: 'Review & Progress',  desc: 'Check session history. See how your scores improve over time.' },
          ].map((s, i) => (
            <motion.div key={i} className="glass-light flex gap-6 p-6" {...fade(i * 0.1)}>
              <span className="font-mono text-3xl font-bold text-[var(--jade)] opacity-40 shrink-0">{s.n}</span>
              <div>
                <h3 className="font-semibold text-[var(--text)] mb-1">{s.title}</h3>
                <p className="text-sm text-[var(--text-dim)]">{s.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-24 px-4 max-w-5xl mx-auto">
        <motion.div className="text-center mb-16" {...fade()}>
          <h2 className="font-display text-4xl font-bold gradient-text mb-4">Trusted by Practitioners</h2>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div key={i} className="glass p-6" {...fade(i * 0.1)}>
              <div className="flex gap-1 mb-3">
                {[...Array(5)].map((_, j) => <Star key={j} size={14} fill="#15b974" className="text-[var(--jade)]" />)}
              </div>
              <p className="text-[var(--text-dim)] text-sm italic mb-4">"{t.text}"</p>
              <p className="text-[var(--text)] font-semibold text-sm">{t.name}</p>
              <p className="text-[var(--text-muted)] text-xs">{t.role}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Pricing placeholder ── */}
      <section id="pricing" className="py-24 px-4 max-w-4xl mx-auto">
        <motion.div className="text-center mb-12" {...fade()}>
          <h2 className="font-display text-4xl font-bold gradient-text mb-4">Simple Pricing</h2>
          <p className="text-[var(--text-dim)]">Open-source core. Professional features coming soon.</p>
        </motion.div>
        <div className="grid md:grid-cols-2 gap-6">
          {[
            { name: 'Open Source', price: 'Free', features: ['Unlimited local analysis', 'Real-time detection', 'Upload analysis', 'Session history'], highlight: false },
            { name: 'Pro Cloud', price: 'Coming Soon', features: ['Everything in Free', 'Cloud sync', 'Multi-device', 'Advanced analytics', 'Team sharing'], highlight: true },
          ].map((p, i) => (
            <motion.div key={i} className={`glass p-8 ${p.highlight ? 'glow-jade border-[var(--jade)]' : ''}`} {...fade(i * 0.1)}>
              {p.highlight && <span className="text-xs font-mono text-[var(--jade)] uppercase tracking-widest">Coming Soon</span>}
              <h3 className="font-display text-2xl font-bold text-[var(--text)] mt-2 mb-1">{p.name}</h3>
              <p className="text-3xl font-bold text-[var(--jade)] mb-6">{p.price}</p>
              <ul className="space-y-3">
                {p.features.map((f, j) => (
                  <li key={j} className="flex items-center gap-2 text-sm text-[var(--text-dim)]">
                    <CheckCircle size={16} className="text-[var(--jade)] shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24 px-4 text-center">
        <motion.div {...fade()}>
          <h2 className="font-display text-4xl font-bold gradient-text mb-6">Ready to Perfect Your Practice?</h2>
          <Link href="/app"
            className="inline-flex items-center gap-2 px-10 py-5 rounded-xl bg-[var(--jade)] text-[var(--bg)] font-bold text-xl hover:brightness-110 transition-all glow-jade">
            Launch YogaAI <ArrowRight size={22} />
          </Link>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[var(--border)] py-8 px-4 text-center text-[var(--text-muted)] text-sm">
        <p>© 2026 YogaAI — Built with YOLOv8 + FastAPI + Next.js</p>
      </footer>
    </div>
  )
}

function ScoreRingPreview({ score }: { score: number }) {
  const r = 28
  const c = 2 * Math.PI * r
  const dash = (score / 100) * c
  return (
    <div className="relative w-20 h-20 shrink-0">
      <svg className="w-full h-full -rotate-90 score-ring" viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} fill="none" stroke="rgba(21,185,116,0.15)" strokeWidth="5" />
        <circle cx="36" cy="36" r={r} fill="none" stroke="#15b974" strokeWidth="5"
          strokeDasharray={`${dash} ${c}`} strokeLinecap="round" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono font-bold text-[var(--jade)] text-lg leading-none">{score}</span>
        <span className="text-[var(--text-muted)] text-xs">/ 100</span>
      </div>
    </div>
  )
}
