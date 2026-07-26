import { Button, Container } from '../components/ui'

export default function NotFound() {
  return (
    <Container className="py-24 text-center sm:py-32">
      <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-gold-600">
        Page not found
      </p>
      <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tightest text-ink">
        That page isn’t here
      </h1>
      <p className="mx-auto mt-4 max-w-md text-[17px] leading-relaxed text-muted">
        The link may be out of date. You can start again from the home page, or
        go straight to institution registration.
      </p>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button to="/" variant="solid">Back to home</Button>
        <Button to="/register">Register your institution</Button>
      </div>
    </Container>
  )
}
