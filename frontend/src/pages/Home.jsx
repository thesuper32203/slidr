import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '../lib/auth-client'
import Banner from '../components/Banner'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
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

  return (
    <>
      <Banner />
      <Navbar />
      <Hero />
      <HowItWorks />
      <Features />
      <Pricing />
      <FAQ />
      <CTAStrip />
      <Footer />
    </>
  )
}
