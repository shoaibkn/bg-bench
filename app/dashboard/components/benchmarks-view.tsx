"use client"

import { useState } from "react"
import { MODEL_REGISTRY, ModelTier } from "@/lib/modelRegistry"
import { Button } from "@/components/ui/button"
import {
  BarChart3,
  DollarSign,
  Zap,
  Layers,
  CheckCircle2,
  HelpCircle,
  TrendingDown,
  Sparkles,
} from "lucide-react"

export default function BenchmarksView() {
  const [imageVolume, setImageVolume] = useState<number>(1000)
  const models = Object.values(MODEL_REGISTRY)

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl border border-border/80 bg-card/60 backdrop-blur flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>AI Cost & Latency Benchmark Matrix</span>
          </div>
          <h2 className="text-2xl font-bold text-foreground">
            Provider Model Comparison
          </h2>
          <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
            Direct comparison of deterministic background segmentation models and generative studio relighting APIs based on fraction-of-a-cent execution cost and alpha channel precision.
          </p>
        </div>

        {/* Interactive Volume Calculator Input */}
        <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2 shrink-0">
          <label className="text-xs font-bold text-foreground flex items-center justify-between gap-4">
            <span>Volume Calculator:</span>
            <span className="text-primary">{imageVolume.toLocaleString()} images/mo</span>
          </label>
          <input
            type="range"
            min="100"
            max="50000"
            step="500"
            value={imageVolume}
            onChange={(e) => setImageVolume(Number(e.target.value))}
            className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
          />
          <div className="flex justify-between text-[10px] text-muted-foreground font-mono">
            <span>100</span>
            <span>25,000</span>
            <span>50,000</span>
          </div>
        </div>
      </div>

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {models.map((model) => {
          const monthlyCost = model.costPerImage * imageVolume
          const isCheapest = model.costPerImage <= 0.005

          return (
            <div
              key={model.tier}
              className={`p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between space-y-4 ${
                isCheapest
                  ? "border-primary/40 bg-card shadow-lg relative overflow-hidden ring-1 ring-primary/20"
                  : "border-border/80 bg-card/60 hover:bg-card/90"
              }`}
            >
              {isCheapest && (
                <div className="absolute top-0 right-0 bg-primary text-primary-foreground text-[9px] font-bold px-3 py-1 rounded-bl-xl uppercase tracking-wider flex items-center gap-1">
                  <TrendingDown className="h-3 w-3" /> Cheapest Tier
                </div>
              )}

              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">
                  {model.category} Tier
                </span>
                <h3 className="font-bold text-base text-foreground">
                  {model.name}
                </h3>
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {model.description}
                </p>
              </div>

              <div className="pt-4 border-t border-border/60 space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground font-medium">Cost / Image:</span>
                  <span className="text-base font-bold text-emerald-500">
                    ${model.costPerImage.toFixed(4)}
                  </span>
                </div>

                <div className="flex items-baseline justify-between bg-accent/40 p-2 rounded-lg">
                  <span className="text-xs font-semibold text-foreground">Est. Monthly Cost:</span>
                  <span className="text-sm font-extrabold text-primary">
                    ${monthlyCost.toFixed(2)}
                  </span>
                </div>

                <div className="pt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>Shadows: {model.supportedShadowModes.join(", ")}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Comparison Matrix Table */}
      <div className="rounded-2xl border border-border/80 bg-card/80 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-border/60 bg-muted/30">
          <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> Comprehensive Model Feature Matrix
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border/60 bg-muted/20 text-muted-foreground uppercase text-[10px] font-semibold">
              <tr>
                <th className="p-4">Provider / Model</th>
                <th className="p-4">Category</th>
                <th className="p-4">Unit Cost</th>
                <th className="p-4">10k Runs Spend</th>
                <th className="p-4">Shadow Handling</th>
                <th className="p-4">Format Output</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40 font-medium">
              {models.map((model) => (
                <tr key={model.tier} className="hover:bg-accent/30 transition-colors">
                  <td className="p-4 font-bold text-foreground">{model.name}</td>
                  <td className="p-4 capitalize">
                    <span className="px-2 py-0.5 rounded-md bg-accent text-[11px]">
                      {model.category}
                    </span>
                  </td>
                  <td className="p-4 text-emerald-500 font-bold">
                    ${model.costPerImage.toFixed(4)}
                  </td>
                  <td className="p-4 text-primary font-bold">
                    ${(model.costPerImage * 10000).toFixed(2)}
                  </td>
                  <td className="p-4 text-muted-foreground">
                    {model.supportedShadowModes.join(" / ")}
                  </td>
                  <td className="p-4 font-mono text-[11px] text-muted-foreground">
                    Transparent PNG (RGBA)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
