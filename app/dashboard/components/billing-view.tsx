"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import {
  CreditCard,
  DollarSign,
  Zap,
  TrendingUp,
  Clock,
  Layers,
  PieChart,
  CheckCircle2,
} from "lucide-react"

export default function BillingView() {
  const jobs = useQuery(api.bgJobs.listJobs, {}) || []
  const completedJobs = jobs.filter((j) => j.status === "completed")

  const totalSpent = completedJobs.reduce((acc, j) => acc + (j.costEstimate || 0), 0)
  const totalExecutionMs = completedJobs.reduce((acc, j) => acc + (j.executionTimeMs || 0), 0)
  const avgExecutionSec = completedJobs.length > 0 ? totalExecutionMs / completedJobs.length / 1000 : 0

  // Spend per provider tier breakdown
  const tierSpend: Record<string, { count: number; spend: number }> = {}
  completedJobs.forEach((job) => {
    const tier = job.tier || "cheapest"
    if (!tierSpend[tier]) {
      tierSpend[tier] = { count: 0, spend: 0 }
    }
    tierSpend[tier].count += 1
    tierSpend[tier].spend += job.costEstimate || 0
  })

  return (
    <div className="space-y-8">
      {/* Overview Cards Header */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-border/80 bg-card/60 backdrop-blur space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Cumulative API Spend</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-500">
            ${totalSpent.toFixed(4)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Sub-cent accurate cost tracking
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-border/80 bg-card/60 backdrop-blur space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Completed Executions</span>
            <Zap className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground">
            {completedJobs.length}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Successful background removal jobs
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-border/80 bg-card/60 backdrop-blur space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Avg Latency / Job</span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground">
            {avgExecutionSec > 0 ? `${avgExecutionSec.toFixed(2)}s` : "N/A"}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Average Sharp + AI provider runtime
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-border/80 bg-card/60 backdrop-blur space-y-2">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
            <span>Current Tier</span>
            <CreditCard className="h-4 w-4 text-primary" />
          </div>
          <p className="text-2xl font-extrabold text-primary">
            SaaS Pay-as-you-go
          </p>
          <p className="text-[11px] text-muted-foreground">
            Zero fixed platform markup
          </p>
        </div>
      </div>

      {/* Breakdown per Model */}
      <div className="rounded-2xl border border-border/80 bg-card/80 p-6 space-y-6">
        <div>
          <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
            <PieChart className="h-5 w-5 text-primary" /> Provider Cost Breakdown
          </h3>
          <p className="text-xs text-muted-foreground">
            Detailed breakdown of job executions and API expenses per model tier.
          </p>
        </div>

        {Object.keys(tierSpend).length === 0 ? (
          <p className="text-xs text-muted-foreground italic">No billing activity recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Object.entries(tierSpend).map(([tier, data]) => (
              <div
                key={tier}
                className="p-4 rounded-xl border border-border/60 bg-background/50 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs capitalize text-foreground">
                    {tier.replace("_", " ")}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                    {data.count} Jobs
                  </span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-xs text-muted-foreground">Total Cost:</span>
                  <span className="text-sm font-extrabold text-emerald-500">
                    ${data.spend.toFixed(4)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
