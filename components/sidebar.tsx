"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import {
  Wand2,
  Images,
  BarChart3,
  CreditCard,
  Settings,
  Sparkles,
  ShieldCheck,
  Zap,
} from "lucide-react"

interface SidebarProps {
  sidebarOpen: boolean
  activeView: string
  setActiveView: (view: string) => void
}

export function Sidebar({ sidebarOpen, activeView, setActiveView }: SidebarProps) {
  const uploads = useQuery(api.files.listUploadedFiles) || []
  const jobs = useQuery(api.bgJobs.listJobs, {}) || []
  const completedJobs = jobs.filter((j) => j.status === "completed")

  const navItems = [
    {
      id: "workbench",
      label: "Workbench",
      icon: Wand2,
      badge: uploads.length > 0 ? `${uploads.length}` : null,
    },
    {
      id: "gallery",
      label: "Image Gallery",
      icon: Images,
      badge: completedJobs.length > 0 ? `${completedJobs.length}` : null,
    },
    {
      id: "benchmarks",
      label: "AI Benchmarks",
      icon: BarChart3,
      badge: "3 Models",
    },
    {
      id: "billing",
      label: "Usage & Costs",
      icon: CreditCard,
      badge: null,
    },
    {
      id: "settings",
      label: "Settings",
      icon: Settings,
      badge: null,
    },
  ]

  if (!sidebarOpen) {
    return (
      <aside className="w-16 border-r border-border/80 bg-card/50 flex flex-col items-center py-4 space-y-4 shrink-0 transition-all">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activeView === item.id

          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              title={item.label}
              className={`p-3 rounded-xl transition-all relative ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <Icon className="h-5 w-5" />
              {item.badge && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-primary text-[9px] font-bold text-primary-foreground border border-background">
                  {item.badge}
                </span>
              )}
            </button>
          )
        })}
      </aside>
    )
  }

  return (
    <aside className="w-64 border-r border-border/80 bg-card/60 backdrop-blur-sm flex flex-col justify-between p-4 shrink-0 transition-all">
      <div className="space-y-6">
        <div className="px-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            SaaS Platform Navigation
          </p>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeView === item.id

            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs transition-all ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md font-semibold"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-muted-foreground border border-border/60"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Pro Plan Card Banner */}
      <div className="p-4 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-purple-500/5 to-transparent space-y-3">
        <div className="flex items-center gap-2 text-primary font-bold text-xs">
          <Sparkles className="h-4 w-4" />
          <span>Pro SaaS Tier</span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          Sub-cent benchmarking active for Fal Bria RMBG 2.0, Photoroom, & Replicate.
        </p>
        <div className="flex items-center justify-between text-[10px] text-emerald-500 font-semibold pt-1">
          <span className="flex items-center gap-1">
            <Zap className="h-3 w-3" /> Sharp C++ Ready
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3 w-3" /> User Isolated
          </span>
        </div>
      </div>
    </aside>
  )
}
