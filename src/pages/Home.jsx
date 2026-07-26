import Hero from '../components/sections/Hero'
import {
  About,
  CompetitionOverview,
  CtaBand,
  Eligibility,
  HowToRegister,
} from '../components/sections'

export default function Home() {
  return (
    <>
      <Hero />
      <About />
      <CompetitionOverview />
      <Eligibility />
      <HowToRegister />
      <CtaBand />
    </>
  )
}
