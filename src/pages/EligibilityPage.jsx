import { CtaBand, Eligibility } from '../components/sections'
import PageHead from '../components/layout/PageHead'

export default function EligibilityPage() {
  return (
    <>
      <PageHead
        eyebrow="Eligibility"
        title="Who can enter"
        lead="Entry is open to tertiary institutions across Niger State."
      />
      <Eligibility compact />
      <CtaBand />
    </>
  )
}
