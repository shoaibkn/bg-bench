"use client"

import { useState } from "react"
import { authClient } from "@/lib/auth-client"
import { useRouter } from "next/navigation"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import {
  LogOut,
  Sparkles,
  Zap,
  DollarSign,
  User,
  ChevronDown,
  Search,
  Sliders,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react"

interface HeaderProps {
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  activeView: string
  setActiveView: (view: string) => void
}

export function Header({
  sidebarOpen,
  setSidebarOpen,
  activeView,
  setActiveView,
}: HeaderProps) {
  const { data: session } = authClient.useSession()
  const router = useRouter()
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  // Fetch jobs for aggregate metrics counter
  const jobs = useQuery(api.bgJobs.listJobs, {}) || []
  const completedJobs = jobs.filter((j) => j.status === "completed")
  const totalSpend = completedJobs.reduce(
    (acc, j) => acc + (j.costEstimate || 0),
    0
  )

  const handleSignOut = async () => {
    await authClient.signOut()
    router.push("/")
  }

  const viewTitles: Record<string, string> = {
    workbench: "Processing Workbench",
    gallery: "Processed Asset Gallery",
    benchmarks: "AI Provider Benchmarks",
    billing: "Usage & Cost Analytics",
    settings: "Account & Provider Settings",
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-card/85 backdrop-blur-md transition-all">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        {/* Left Section: Sidebar toggle & Logo / Title */}
        <div className="flex items-center gap-3 sm:gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors focus:outline-none"
            title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-5 w-5" />
            ) : (
              <PanelLeftOpen className="h-5 w-5" />
            )}
          </button>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-primary to-purple-600 text-primary-foreground font-extrabold text-sm shadow-md">
              BG
            </div>
            <div className="hidden sm:flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-foreground">
                  BG Bench Pro
                </span>
                <span className="rounded-full bg-primary/10 border border-primary/20 px-2 py-0.5 text-[10px] font-semibold text-primary">
                  SaaS Enterprise
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-medium">
                {viewTitles[activeView] || "Dashboard"}
              </span>
            </div>
          </div>
        </div>

        {/* Middle Section: Quick Search & Live Cost Counter */}
        <div className="hidden md:flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search uploads or jobs..."
              className="h-9 w-48 lg:w-64 pl-8 pr-3 text-xs rounded-full border border-input/60 bg-background/60 focus:bg-background focus:outline-none focus:ring-2 focus:ring-primary/40 text-foreground transition-all"
            />
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border/80 bg-background/50 text-xs shadow-sm">
            <div className="flex items-center gap-1 text-emerald-500 font-semibold">
              <DollarSign className="h-3.5 w-3.5" />
              <span>${totalSpend.toFixed(4)}</span>
            </div>
            <span className="text-muted-foreground">•</span>
            <div className="flex items-center gap-1 text-muted-foreground font-medium">
              <Zap className="h-3.5 w-3.5 text-amber-500" />
              <span>{completedJobs.length} Runs</span>
            </div>
          </div>
        </div>

        {/* Right Section: User Profile & Actions */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-2 p-1.5 rounded-xl border border-border/60 hover:bg-accent/50 transition-all focus:outline-none"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-xs border border-primary/20">
                {session?.user?.name?.[0]?.toUpperCase() ||
                  session?.user?.email?.[0]?.toUpperCase() ||
                  "U"}
              </div>
              <div className="hidden lg:flex flex-col text-left pr-1">
                <span className="text-xs font-semibold text-foreground leading-tight">
                  {session?.user?.name || "User Account"}
                </span>
                <span className="text-[10px] text-muted-foreground truncate max-w-[120px]">
                  {session?.user?.email}
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            </button>

            {userMenuOpen && (
              <div
                className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-card shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2"
                onMouseLeave={() => setUserMenuOpen(false)}
              >
                <div className="px-3 py-2 border-b border-border/60 mb-1">
                  <p className="text-xs font-bold text-foreground">
                    {session?.user?.name || "Authenticated User"}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {session?.user?.email}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setActiveView("settings")
                    setUserMenuOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-lg hover:bg-accent text-foreground transition-colors font-medium"
                >
                  <User className="h-3.5 w-3.5 text-muted-foreground" />
                  Account Settings
                </button>

                <button
                  onClick={() => {
                    setActiveView("benchmarks")
                    setUserMenuOpen(false)
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-lg hover:bg-accent text-foreground transition-colors font-medium"
                >
                  <Sliders className="h-3.5 w-3.5 text-muted-foreground" />
                  Model Pricing Calculator
                </button>

                <div className="border-t border-border/60 my-1 pt-1">
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs rounded-lg hover:bg-destructive/10 text-destructive font-medium transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
