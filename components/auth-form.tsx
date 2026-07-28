"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Loader2, Mail, Lock, CheckCircle2, AlertCircle, KeyRound } from "lucide-react"

const DEFAULT_EMAIL = "admin@bgbench.com"
const DEFAULT_PASSWORD = "AdminPassword123!"

export function AuthForm() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [email, setEmail] = useState(DEFAULT_EMAIL)
  const [password, setPassword] = useState(DEFAULT_PASSWORD)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!isPending && session?.user) {
      router.push("/dashboard")
    }
  }, [session, isPending, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    setLoading(true)

    try {
      // 1. Attempt standard sign in
      let res = await authClient.signIn.email({
        email,
        password,
      })

      // 2. If sign in fails, automatically attempt auto-seeding the user
      if (res.error) {
        const signUpRes = await authClient.signUp.email({
          email,
          password,
          name: "Admin User",
        })

        if (!signUpRes.error) {
          // Retry sign in after seeding
          res = await authClient.signIn.email({
            email,
            password,
          })
        }
      }

      if (res.error) {
        setError(res.error.message || "Failed to sign in. Please verify your credentials.")
      } else {
        setSuccessMsg("Signed in successfully! Redirecting...")
        router.push("/dashboard")
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred")
    } finally {
      setLoading(false)
    }
  }

  const fillDefaultCredentials = () => {
    setEmail(DEFAULT_EMAIL)
    setPassword(DEFAULT_PASSWORD)
    setError(null)
  }

  if (isPending) {
    return (
      <div className="flex items-center justify-center p-8 text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading session...
      </div>
    )
  }

  if (session?.user) {
    return (
      <div className="w-full max-w-md p-6 rounded-xl border border-border bg-card shadow-sm space-y-4 text-center">
        <div className="flex items-center justify-center gap-3 pb-2">
          <div className="h-12 w-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-xl">
            {session.user.name?.[0]?.toUpperCase() || session.user.email?.[0]?.toUpperCase() || "U"}
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-foreground">{session.user.name || "Authenticated User"}</h3>
          <p className="text-xs text-muted-foreground">{session.user.email}</p>
        </div>
        <div className="pt-2 flex flex-col items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-emerald-500 font-medium">
            <CheckCircle2 className="h-4 w-4" />
            Signed in — Redirecting to Dashboard...
          </div>
          <Button
            size="sm"
            onClick={() => router.push("/dashboard")}
            className="w-full"
          >
            Go to Dashboard
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-card shadow-lg p-6 space-y-6">
      <div className="space-y-1 text-center">
        <h2 className="text-xl font-bold tracking-tight text-foreground">Sign In</h2>
        <p className="text-xs text-muted-foreground">Enter your email and password to access your account</p>
      </div>

      {/* Production Default Seeded Credentials Card */}
      <div className="p-3 rounded-lg border border-primary/20 bg-primary/5 text-xs space-y-1.5">
        <div className="flex items-center justify-between font-medium text-foreground">
          <span className="flex items-center gap-1.5 text-primary font-semibold">
            <KeyRound className="h-3.5 w-3.5" />
            Default Production Account
          </span>
          <button
            type="button"
            onClick={fillDefaultCredentials}
            className="text-[11px] text-primary hover:underline font-medium"
          >
            Auto-fill
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 text-muted-foreground text-[11px] pt-1 border-t border-primary/10">
          <div>
            <span className="font-medium text-foreground">Email:</span> {DEFAULT_EMAIL}
          </div>
          <div>
            <span className="font-medium text-foreground">Password:</span> {DEFAULT_PASSWORD}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 text-xs rounded-lg border border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 text-xs rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 flex items-start gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-medium text-foreground">Password</label>
          <div className="relative">
            <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
            />
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full mt-2" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Signing In...
            </>
          ) : (
            "Sign In"
          )}
        </Button>
      </form>
    </div>
  )
}
