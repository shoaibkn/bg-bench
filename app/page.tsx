import { AuthForm } from "@/components/auth-form"
import { Sparkles, Layers, DollarSign, Zap, ShieldCheck } from "lucide-react"

export default function Page() {
  return (
    <main className="relative min-h-screen flex flex-col items-center justify-center p-6 bg-background overflow-hidden selection:bg-primary selection:text-primary-foreground">
      {/* Dynamic Background Effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.15),rgba(255,255,255,0))]" />
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-center py-12">
        {/* Hero Copy & Features */}
        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/20 bg-primary/10 text-primary text-xs font-semibold tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Background Extraction & Cost Benchmarking SaaS</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]">
            Benchmark AI Background Removal at <span className="bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent">Fractional Cent Costs</span>
          </h1>

          <p className="text-base text-muted-foreground max-w-xl mx-auto lg:mx-0 leading-relaxed">
            Upload product assets, configure exact PPI & resolution density, and compare extraction quality & latency across Bria RMBG 2.0, Photoroom, and Replicate IC-Light.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-left">
            <div className="p-3.5 rounded-xl border border-border/60 bg-card/50 backdrop-blur space-y-1">
              <div className="flex items-center gap-2 text-primary font-semibold text-xs">
                <DollarSign className="h-4 w-4" />
                Sub-Cent Precision
              </div>
              <p className="text-[11px] text-muted-foreground">Track exact $0.0012 to $0.005 API cost per generation</p>
            </div>

            <div className="p-3.5 rounded-xl border border-border/60 bg-card/50 backdrop-blur space-y-1">
              <div className="flex items-center gap-2 text-primary font-semibold text-xs">
                <Layers className="h-4 w-4" />
                Sharp C++ Engine
              </div>
              <p className="text-[11px] text-muted-foreground">Exact target width, height, and density metadata</p>
            </div>

            <div className="p-3.5 rounded-xl border border-border/60 bg-card/50 backdrop-blur space-y-1">
              <div className="flex items-center gap-2 text-primary font-semibold text-xs">
                <Zap className="h-4 w-4" />
                Convex Realtime
              </div>
              <p className="text-[11px] text-muted-foreground">Asynchronous queue with background actions</p>
            </div>
          </div>
        </div>

        {/* Auth Form Container */}
        <div className="lg:col-span-5 flex justify-center w-full">
          <AuthForm />
        </div>
      </div>

      <footer className="relative z-10 py-6 text-center text-xs text-muted-foreground border-t border-border/40 w-full max-w-5xl mt-auto">
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground">BG Bench Enterprise</span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Powered by BetterAuth & Convex
          </span>
        </div>
      </footer>
    </main>
  )
}

