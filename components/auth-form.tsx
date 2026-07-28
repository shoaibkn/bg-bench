"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Loader2, Mail, Lock, User, CheckCircle2, AlertCircle } from "lucide-react"

export function AuthForm() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [mode, setMode] = useState<"signin" | "signup">("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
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
      if (mode === "signup") {
        const res = await authClient.signUp.email({
          email,
          password,
          name,
        })
        if (res.error) {
          setError(res.error.message || "Failed to sign up")
        } else {
          setSuccessMsg("Account created successfully! Redirecting...")
          router.push("/dashboard")
        }
      } else {
        const res = await authClient.signIn.email({
          email,
          password,
        })
        if (res.error) {
          setError(res.error.message || "Failed to sign in")
        } else {
          setSuccessMsg("Signed in successfully! Redirecting...")
          router.push("/dashboard")
        }
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred")
    } finally {
      setLoading(false)
    }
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
      <div className="flex border-b border-border">
        <button
          type="button"
          onClick={() => {
            setMode("signin")
            setError(null)
          }}
          className={`flex-1 pb-3 text-sm font-medium transition-colors border-b-2 ${
            mode === "signin"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode("signup")
            setError(null)
          }}
          className={`flex-1 pb-3 text-sm font-medium transition-colors border-b-2 ${
            mode === "signup"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Create Account
        </button>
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
        {mode === "signup" && (
          <div className="space-y-1">
            <label className="text-xs font-medium text-foreground">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Jane Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring text-foreground"
              />
            </div>
          </div>
        )}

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
              {mode === "signup" ? "Creating Account..." : "Signing In..."}
            </>
          ) : mode === "signup" ? (
            "Create Account"
          ) : (
            "Sign In"
          )}
        </Button>
      </form>
    </div>
  )
}
