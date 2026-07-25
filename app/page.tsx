import { AuthForm } from "@/components/auth-form"

export default function Page() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center p-6 bg-background">
      <div className="w-full max-w-md space-y-6 text-center mb-4">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Welcome
        </h1>
        <p className="text-sm text-muted-foreground">
          Sign in or create an account with email &amp; password powered by{" "}
          <span className="font-semibold text-foreground">@convex-dev/better-auth</span>
        </p>
      </div>

      <AuthForm />
    </main>
  )
}
