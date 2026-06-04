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
