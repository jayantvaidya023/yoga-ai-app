import type { Metadata } from 'next'
import { Playfair_Display, DM_Sans, JetBrains_Mono } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import './globals.css'

const display = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const body = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'YogaAI — Real-Time Pose Intelligence',
  description: 'AI-powered yoga coaching with real-time feedback and pose analysis.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${display.variable} ${body.variable} ${mono.variable} font-body antialiased`}>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0f1a14',
              color: '#d1fae5',
              border: '1px solid #15b974',
              fontFamily: 'var(--font-body)',
            },
          }}
        />
        {children}
      </body>
    </html>
  )
}
