import { About as AboutSection, CtaBand } from '../components/sections'
import PageHead from '../components/layout/PageHead'

export default function About() {
  return (
    <>
      <PageHead
        eyebrow="About"
        title="Why this competition exists"
        lead="Organised by the Joint Campus Council, Niger Axis, for tertiary institutions across Niger State."
      />
      <AboutSection />
      <CtaBand />
    </>
  )
}
