"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import {
  Loader2,
  Mail,
  Lock,
  User,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  KeyRound,
  RotateCw,
  ArrowLeft,
} from "lucide-react"

export function AuthForm() {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()
  const [mode, setMode] = useState<"signin" | "signup" | "otp">("signin")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [name, setName] = useState("")
  const [otpCode, setOtpCode] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [resendingOtp, setResendingOtp] = useState(false)
  const [resendCooldown, setResendCooldown] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!isPending && session?.user) {
      if (session.user.emailVerified === false) {
        setMode("otp")
        if (session.user.email) {
          setEmail(session.user.email)
        }
      } else if (mode !== "otp") {
        router.push("/dashboard")
      }
    }
  }, [session, isPending, router, mode])

  // Cooldown countdown timer for Resend OTP button
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setInterval(() => {
        setResendCooldown((prev) => prev - 1)
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [resendCooldown])

  const handleResendOtp = async () => {
    if (!email.trim() || resendCooldown > 0) return
    setError(null)
    setSuccessMsg(null)
    setResendingOtp(true)

    try {
      const res = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: "email-verification",
      })

      if (res?.error) {
        setError(res.error.message || "Failed to resend OTP via Resend")
      } else {
        setSuccessMsg("A new 6-digit confirmation code was sent from bg-bench@lumin8.in!")
        setResendCooldown(30)
      }
    } catch (err: any) {
      setError(err.message || "An error occurred while resending the OTP code")
    } finally {
      setResendingOtp(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otpCode.trim() || otpCode.trim().length < 6) {
      setError("Please enter the full 6-digit OTP code")
      return
    }

    setError(null)
    setSuccessMsg(null)
    setLoading(true)

    try {
      const res = await authClient.emailOtp.verifyEmail({
        email: email.trim(),
        otp: otpCode.trim(),
      })

      if (res?.error) {
        setError(res.error.message || "Invalid or expired OTP code")
      } else {
        setSuccessMsg("Email verified successfully! Redirecting to Dashboard...")
        setTimeout(() => {
          router.push("/dashboard")
        }, 800)
      }
    } catch (err: any) {
      setError(err.message || "OTP verification failed")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)

    if (mode === "signup") {
      if (!name.trim()) {
        setError("Please enter your full name")
        return
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long")
        return
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match")
        return
      }
    }

    setLoading(true)

    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim(),
        })

        if (res?.error) {
          setError(res.error.message || "Failed to create account")
        } else {
          // Send verification OTP using Resend component from bg-bench@lumin8.in
          await authClient.emailOtp.sendVerificationOtp({
            email: email.trim(),
            type: "email-verification",
          })
          setSuccessMsg("Account created! Enter the 6-digit OTP code sent from bg-bench@lumin8.in.")
          setMode("otp")
          setResendCooldown(30)
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        })

        if (res?.error) {
          setError(res.error.message || "Invalid email or password")
        } else {
          setSuccessMsg("Signed in successfully! Redirecting...")
          setTimeout(() => {
            router.push("/dashboard")
          }, 600)
        }
      }
    } catch (err: any) {
      setError(err.message || "An unexpected authentication error occurred")
    } finally {
      setLoading(false)
    }
  }

  if (isPending) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-muted-foreground gap-3">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <span className="text-sm font-medium">Verifying session credentials...</span>
      </div>
    )
  }

  if (session?.user && session.user.emailVerified && mode !== "otp") {
    return (
      <div className="w-full max-w-md p-6 rounded-2xl border border-border bg-card/95 shadow-xl space-y-4 text-center backdrop-blur">
        <div className="flex items-center justify-center gap-3 pb-2">
          <div className="h-14 w-14 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl border border-primary/20">
            {session.user.name?.[0]?.toUpperCase() || session.user.email?.[0]?.toUpperCase() || "U"}
          </div>
        </div>
        <div>
          <h3 className="font-semibold text-lg text-foreground">{session.user.name || "Authenticated User"}</h3>
          <p className="text-xs text-muted-foreground">{session.user.email}</p>
        </div>
        <div className="pt-2 flex flex-col items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-emerald-500 font-medium bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Signed in — Redirecting to Dashboard...
          </div>
          <Button
            size="lg"
            onClick={() => router.push("/dashboard")}
            className="w-full font-semibold"
          >
            Launch Dashboard
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-border/80 bg-card/90 shadow-2xl p-6 sm:p-8 space-y-6 backdrop-blur-xl">
      {/* Navigation Tabs */}
      {mode !== "otp" ? (
        <div className="flex border-b border-border/60">
          <button
            type="button"
            onClick={() => {
              setMode("signin")
              setError(null)
              setSuccessMsg(null)
            }}
            className={`flex-1 pb-3 text-sm font-semibold transition-all border-b-2 ${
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
              setSuccessMsg(null)
            }}
            className={`flex-1 pb-3 text-sm font-semibold transition-all border-b-2 ${
              mode === "signup"
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            Create Account
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <button
            type="button"
            onClick={() => {
              setMode("signup")
              setError(null)
              setSuccessMsg(null)
            }}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Signup
          </button>
          <span className="text-xs font-bold text-primary flex items-center gap-1">
            <KeyRound className="h-3.5 w-3.5" /> Resend OTP Verification
          </span>
        </div>
      )}

      {error && (
        <div className="p-3 text-xs rounded-xl border border-destructive/30 bg-destructive/10 text-destructive flex items-start gap-2.5 animate-in fade-in slide-in-from-top-1">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed font-medium">{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 text-xs rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 flex items-start gap-2.5 animate-in fade-in slide-in-from-top-1">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="leading-relaxed font-medium">{successMsg}</span>
        </div>
      )}

      {mode === "otp" ? (
        /* OTP Verification Form */
        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div className="space-y-2 text-center">
            <p className="text-xs text-muted-foreground leading-relaxed">
              We sent a 6-digit confirmation code to <strong className="text-foreground">{email}</strong> from <span className="text-primary font-mono font-semibold">bg-bench@lumin8.in</span>.
            </p>
            <div className="relative pt-2">
              <KeyRound className="absolute left-3 top-5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="123456"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                required
                className="w-full pl-9 pr-3 py-3 text-center text-xl font-mono tracking-widest rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground transition-all"
              />
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full font-semibold text-sm shadow-md" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Verifying OTP Code...
              </>
            ) : (
              "Confirm & Verify Email"
            )}
          </Button>

          {/* Resend Email OTP Section */}
          <div className="pt-2 border-t border-border/40 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendingOtp || resendCooldown > 0}
              className="flex items-center gap-1.5 text-xs text-primary font-semibold hover:underline disabled:opacity-50 disabled:no-underline transition-all"
            >
              {resendingOtp ? (
                <>
                  <RotateCw className="h-3.5 w-3.5 animate-spin" />
                  Sending email via Resend...
                </>
              ) : resendCooldown > 0 ? (
                `Resend OTP in ${resendCooldown}s`
              ) : (
                <>
                  <RotateCw className="h-3.5 w-3.5" />
                  Resend Email OTP
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* Sign In / Sign Up Form */
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Full Name</label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground transition-all"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="email"
                placeholder="name@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground transition-all"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                className="w-full pl-9 pr-10 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === "signup" && (
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">Confirm Password</label>
              <div className="relative">
                <ShieldCheck className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground transition-all"
                />
              </div>
            </div>
          )}

          <Button type="submit" size="lg" className="w-full mt-3 font-semibold text-sm shadow-md" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                {mode === "signup" ? "Creating Account & Sending OTP..." : "Signing In..."}
              </>
            ) : mode === "signup" ? (
              "Create SaaS Account & Send Email OTP"
            ) : (
              "Sign In to Dashboard"
            )}
          </Button>

          {mode === "signin" && (
            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  if (!email) {
                    setError("Please enter your email address first")
                    return
                  }
                  handleResendOtp()
                  setMode("otp")
                }}
                className="text-xs text-muted-foreground hover:text-primary font-medium transition-colors"
              >
                Have a pending verification code? <span className="underline">Verify OTP</span>
              </button>
            </div>
          )}
        </form>
      )}
    </div>
  )
}
