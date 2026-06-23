import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../lib/auth-client'
import SeoHead from '../components/SeoHead'
import Banner from '../components/Banner'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import Marquee from '../components/Marquee'
import ProblemStat from '../components/ProblemStat'
import HowItWorks from '../components/HowItWorks'
import Features from '../components/Features'
import Pricing from '../components/Pricing'
import FAQ from '../components/FAQ'
import CTAStrip from '../components/CTAStrip'
import Footer from '../components/Footer'

export default function Home() {
  const { data: session, isPending } = useSession()
  const navigate = useNavigate()

  useEffect(() => {
    if (!isPending && session?.user) {
      navigate('/dashboard', { replace: true })
    }
  }, [isPending, session])

  // landing-only motion: scroll reveals + spotlight-follow feature cards
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const revealEls = Array.from(document.querySelectorAll('.reveal'))
    if (reduce) {
      revealEls.forEach((el) => el.classList.add('in'))
      return
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target) }
      })
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' })
    revealEls.forEach((el) => io.observe(el))

    const cards = Array.from(document.querySelectorAll('.feature'))
    const cleanups = cards.map((card) => {
      let raf = 0
      const onMove = (e) => {
        if (raf) return
        raf = requestAnimationFrame(() => {
          const r = card.getBoundingClientRect()
          card.style.setProperty('--mx', `${e.clientX - r.left}px`)
          card.style.setProperty('--my', `${e.clientY - r.top}px`)
          raf = 0
        })
      }
      card.addEventListener('pointermove', onMove)
      return () => { card.removeEventListener('pointermove', onMove); if (raf) cancelAnimationFrame(raf) }
    })

    return () => { io.disconnect(); cleanups.forEach((fn) => fn()) }
  }, [])

  return (
    <>
      <SeoHead
        title="Slidr — TikTok Slideshow Automation"
        description="Slidr automates TikTok photo slideshows — generate images, add captions, and schedule slideshow posts to TikTok in minutes."
        path="/"
        ogType="website"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'Slidr',
          applicationCategory: 'MultimediaApplication',
          operatingSystem: 'Web',
          url: 'https://slidr.cloud/',
          description: 'Slidr automates TikTok photo slideshows — generate images, add captions, and schedule slideshow posts to TikTok in minutes.',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          publisher: { '@type': 'Organization', name: 'Slidr', url: 'https://slidr.cloud/' },
        }}
      />
      <Banner />
      <Navbar />
      <Hero />
      <Marquee />
      <ProblemStat />
      <HowItWorks />
      <Features />
      <Pricing />
      <FAQ />
      <CTAStrip />
      <Footer />
    </>
  )
}
