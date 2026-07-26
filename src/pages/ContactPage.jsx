import { Contact } from '../components/sections'
import PageHead from '../components/layout/PageHead'

export default function ContactPage() {
  return (
    <>
      <PageHead
        eyebrow="Contact"
        title="Talk to the organisers"
        lead="Questions about entry, eligibility or fixtures."
      />
      <Contact />
    </>
  )
}
