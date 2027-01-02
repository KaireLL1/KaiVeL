import type { Metadata } from 'next'
import './globals.css'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import BottomNav from '@/components/BottomNav'
import WelcomeModal from '@/components/WelcomeModal'

export const metadata: Metadata = {
  metadataBase: new URL('https://kaivel.kairel.my.id'),
  title: { default: 'KaiVel — Baca Manga & Manhwa', template: '%s | KaiVel' },
  description: 'Platform baca manga, manhwa, dan manhua terlengkap. Baca gratis, update cepat.',
  keywords: ['KaiVel', 'manga', 'manhwa', 'manhua', 'baca manga', 'komik online'],
  alternates: { canonical: '/' },
  openGraph: {
    title: 'KaiVel — Baca Manga & Manhwa',
    description: 'Platform baca manga, manhwa, dan manhua terlengkap.',
    url: 'https://kaivel.kairel.my.id',
    siteName: 'KaiVel',
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'KaiVel — Baca Manga & Manhwa',
    description: 'Platform baca manga, manhwa, dan manhua terlengkap.',
  },
  robots: { index: true, follow: true },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>
        <Navbar />
        <main>{children}</main>
        <Footer />
        <BottomNav />
        <WelcomeModal />
      </body>
    </html>
  )
}
