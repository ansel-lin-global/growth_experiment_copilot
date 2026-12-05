import type { Metadata } from 'next'
import { IBM_Plex_Sans, Source_Code_Pro } from 'next/font/google'
import './globals.css'
import Navigation from '@/components/Navigation'

const plex = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex' })
const code = Source_Code_Pro({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-code' })

export const metadata: Metadata = {
  title: 'Growth Experiment Copilot',
  description: 'AI-powered experiment design and A/B test analysis',
  icons: { icon: '/favicon.png' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${plex.variable} ${code.variable}`}>
      <body className="min-h-screen">
        <Navigation />
        <main>{children}</main>
      </body>
    </html>
  )
}
