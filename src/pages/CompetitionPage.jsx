import { CompetitionOverview, CtaBand, HowToRegister } from '../components/sections'
import PageHead from '../components/layout/PageHead'
import { competition } from '../config/competition'

export default function CompetitionPage() {
  return (
    <>
      <PageHead eyebrow="Competition" title={competition.title} lead={competition.intro} />
      <CompetitionOverview />
      <HowToRegister />
      <CtaBand />
    </>
  )
}
