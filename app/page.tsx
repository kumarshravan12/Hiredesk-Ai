import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <span className="text-xs font-semibold">HD</span>
            </div>
            <span className="font-semibold tracking-tight">HireDesk AI</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" render={<Link href="/login" />}>
              Sign in
            </Button>
            <Button size="sm" render={<Link href="/signup" />}>
              Get started
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <div className="mb-6 inline-flex items-center rounded-full border bg-muted/50 px-3 py-1 text-xs text-muted-foreground">
          AI-powered recruiting platform
        </div>
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Hire smarter with{" "}
          <span className="bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
            HireDesk AI
          </span>
        </h1>
        <p className="mt-4 max-w-lg text-base text-muted-foreground">
          Streamline your hiring workflow, screen candidates faster, and build
          your dream team — all in one place.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button size="lg" className="h-10 px-6 text-sm" render={<Link href="/signup" />}>
            Create free account
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="h-10 px-6 text-sm"
            render={<Link href="/login" />}
          >
            Sign in
          </Button>
        </div>
      </main>
    </div>
  )
}
