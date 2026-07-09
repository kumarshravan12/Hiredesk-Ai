import { Suspense } from "react"
import { SignInForm } from "@/components/auth/sign-in-form"
import { Spinner } from "@/components/ui/spinner"

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-full flex-1 items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <SignInForm />
    </Suspense>
  )
}
