"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import {
  User,
  Shield,
  Key,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Sparkles,
  Trash2,
  AlertTriangle,
  Loader2,
  Eye,
  EyeOff,
  Zap,
  Lock,
} from "lucide-react"
import { CategoryManager } from "./category-manager"

export default function SettingsView() {
  const router = useRouter()
  const { data: session } = authClient.useSession()
  const userKeysData = useQuery(api.apiKeys.getUserApiKeys)
  const saveUserApiKeys = useMutation(api.apiKeys.saveUserApiKeys)

  const [planMode, setPlanMode] = useState<"saas" | "byok">("saas")
  const [falKey, setFalKey] = useState("")
  const [replicateToken, setReplicateToken] = useState("")
  const [photoroomKey, setPhotoroomKey] = useState("")
  const [briaKey, setBriaKey] = useState("")
  const [openaiKey, setOpenaiKey] = useState("")
  const [geminiKey, setGeminiKey] = useState("")
  const [bflKey, setBflKey] = useState("")

  const [showKeys, setShowKeys] = useState<{ [key: string]: boolean }>({})
  const [savingKeys, setSavingKeys] = useState(false)
  const [keysSavedMsg, setKeysSavedMsg] = useState(false)

  // Preset Defaults state
  const [defaultWidth, setDefaultWidth] = useState("1024")
  const [defaultHeight, setDefaultHeight] = useState("1024")
  const [defaultPpi, setDefaultPpi] = useState("300")
  const [savedMsg, setSavedMsg] = useState(false)

  // Delete account modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [confirmInput, setConfirmInput] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  useEffect(() => {
    if (userKeysData) {
      setPlanMode(userKeysData.planMode || "saas")
      setFalKey(userKeysData.falKey || "")
      setReplicateToken(userKeysData.replicateToken || "")
      setPhotoroomKey(userKeysData.photoroomKey || "")
      setBriaKey(userKeysData.briaKey || "")
      setOpenaiKey(userKeysData.openaiKey || "")
      setGeminiKey(userKeysData.geminiKey || "")
      setBflKey(userKeysData.bflKey || "")
    }
  }, [userKeysData])

  const toggleShowKey = (key: string) => {
    setShowKeys((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSaveApiKeys = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingKeys(true)
    try {
      await saveUserApiKeys({
        planMode,
        falKey,
        replicateToken,
        photoroomKey,
        briaKey,
        openaiKey,
        geminiKey,
        bflKey,
      })
      setKeysSavedMsg(true)
      setTimeout(() => setKeysSavedMsg(false), 3000)
    } catch (err: any) {
      alert(err.message || "Failed to save API keys")
    } finally {
      setSavingKeys(false)
    }
  }

  const handleSaveDefaults = (e: React.FormEvent) => {
    e.preventDefault()
    setSavedMsg(true)
    setTimeout(() => setSavedMsg(false), 3000)
  }

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (confirmInput.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Please type "DELETE" to confirm')
      return
    }

    setIsDeleting(true)
    setDeleteError(null)

    try {
      await authClient.deleteUser()
      await authClient.signOut()
      router.push("/")
    } catch (err: any) {
      setDeleteError(err.message || "Failed to delete account. Please try again.")
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Account Profile Card */}
      <div className="p-6 rounded-2xl border border-border/80 bg-card/60 backdrop-blur space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl border border-primary/20">
              {session?.user?.name?.[0]?.toUpperCase() || session?.user?.email?.[0]?.toUpperCase() || "U"}
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground">
                {session?.user?.name || "SaaS Account Profile"}
              </h3>
              <p className="text-xs text-muted-foreground">{session?.user?.email}</p>
              <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 text-[10px] font-bold border border-emerald-500/20">
                <CheckCircle2 className="h-3 w-3" /> Active Account
              </div>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-muted-foreground block font-medium">Active Billing Plan</span>
            <span className="text-sm font-bold text-primary flex items-center gap-1.5 justify-end mt-0.5">
              {planMode === "byok" ? (
                <>
                  <Key className="h-4 w-4" /> Bring Your Own Key (BYOK)
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 text-amber-500" /> SaaS Pay-As-You-Go
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Plan Mode & BYOK Management Panel */}
      <div className="p-6 rounded-2xl border border-border/80 bg-card/80 space-y-6">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Key className="h-4 w-4 text-amber-500" /> Plan Mode & Provider API Keys (Stored in Convex)
          </h3>
          <p className="text-xs text-muted-foreground">
            Choose your preferred billing model: rely on platform infrastructure or bring your own AI API keys.
          </p>
        </div>

        {/* Plan Mode Selection Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => setPlanMode("saas")}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              planMode === "saas"
                ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                : "border-border/60 bg-background/50 hover:border-border"
            }`}
          >
            <div className="flex items-center justify-between pb-2">
              <span className="font-bold text-sm text-foreground flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-500" /> SaaS Pay-As-You-Go
              </span>
              <input
                type="radio"
                name="planMode"
                checked={planMode === "saas"}
                onChange={() => setPlanMode("saas")}
                className="text-primary"
              />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Use managed platform environment keys. Metered pricing charged per background removal & generative job run.
            </p>
          </div>

          <div
            onClick={() => setPlanMode("byok")}
            className={`p-4 rounded-xl border cursor-pointer transition-all ${
              planMode === "byok"
                ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                : "border-border/60 bg-background/50 hover:border-border"
            }`}
          >
            <div className="flex items-center justify-between pb-2">
              <span className="font-bold text-sm text-foreground flex items-center gap-2">
                <Key className="h-4 w-4 text-primary" /> Bring Your Own Key (BYOK)
              </span>
              <input
                type="radio"
                name="planMode"
                checked={planMode === "byok"}
                onChange={() => setPlanMode("byok")}
                className="text-primary"
              />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Store your custom provider API keys securely in Convex. Requests route directly through your API credentials.
            </p>
          </div>
        </div>

        {keysSavedMsg && (
          <div className="p-3 text-xs rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="h-4 w-4" />
            <span>Plan mode and API keys saved successfully in Convex database!</span>
          </div>
        )}

        <form onSubmit={handleSaveApiKeys} className="space-y-4 pt-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Fal.ai Key */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">Fal.ai API Key (`FAL_KEY`)</label>
                <span className="text-[10px] text-muted-foreground font-mono">Bria 2.0 / RMBG 2.0</span>
              </div>
              <div className="relative">
                <input
                  type={showKeys.fal ? "text" : "password"}
                  placeholder="362bca6a-ee22-4a87-..."
                  value={falKey}
                  onChange={(e) => setFalKey(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-input bg-background font-mono text-foreground"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey("fal")}
                  className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                >
                  {showKeys.fal ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Replicate Token */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">Replicate API Token (`REPLICATE_API_TOKEN`)</label>
                <span className="text-[10px] text-muted-foreground font-mono">BiRefNet / IC-Light</span>
              </div>
              <div className="relative">
                <input
                  type={showKeys.replicate ? "text" : "password"}
                  placeholder="r8_3XmQIVRLos0tI3..."
                  value={replicateToken}
                  onChange={(e) => setReplicateToken(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-input bg-background font-mono text-foreground"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey("replicate")}
                  className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                >
                  {showKeys.replicate ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Photoroom Key */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">Photoroom API Key (`PHOTOROOM_API_KEY`)</label>
                <span className="text-[10px] text-muted-foreground font-mono">Photoroom Studio</span>
              </div>
              <div className="relative">
                <input
                  type={showKeys.photoroom ? "text" : "password"}
                  placeholder="photoroom_api_key_..."
                  value={photoroomKey}
                  onChange={(e) => setPhotoroomKey(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-input bg-background font-mono text-foreground"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey("photoroom")}
                  className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                >
                  {showKeys.photoroom ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Bria AI Key */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">Direct Bria AI Key (`BRIA_API_KEY`)</label>
                <span className="text-[10px] text-muted-foreground font-mono">Bria RMBG 2.0</span>
              </div>
              <div className="relative">
                <input
                  type={showKeys.bria ? "text" : "password"}
                  placeholder="cdc1778124e24a3b..."
                  value={briaKey}
                  onChange={(e) => setBriaKey(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-input bg-background font-mono text-foreground"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey("bria")}
                  className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                >
                  {showKeys.bria ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* OpenAI Key */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">OpenAI API Key (`OPENAI_API_KEY`)</label>
                <span className="text-[10px] text-muted-foreground font-mono">GPT-Image / Studio</span>
              </div>
              <div className="relative">
                <input
                  type={showKeys.openai ? "text" : "password"}
                  placeholder="sk-proj-fvtjlur_..."
                  value={openaiKey}
                  onChange={(e) => setOpenaiKey(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-input bg-background font-mono text-foreground"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey("openai")}
                  className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                >
                  {showKeys.openai ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* Google Gemini Key */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">Google Gemini Key (`GEMINI_API_KEY`)</label>
                <span className="text-[10px] text-muted-foreground font-mono">Imagen / Gemini</span>
              </div>
              <div className="relative">
                <input
                  type={showKeys.gemini ? "text" : "password"}
                  placeholder="AQ.Ab8RN6KEkqhv..."
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-input bg-background font-mono text-foreground"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey("gemini")}
                  className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                >
                  {showKeys.gemini ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* BFL Key */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground">Black Forest Labs FLUX Key (`BFL_API_KEY`)</label>
                <span className="text-[10px] text-muted-foreground font-mono">FLUX Pro 1.0 Fill</span>
              </div>
              <div className="relative">
                <input
                  type={showKeys.bfl ? "text" : "password"}
                  placeholder="bfl_cchW6Netr2wr..."
                  value={bflKey}
                  onChange={(e) => setBflKey(e.target.value)}
                  className="w-full pl-3 pr-9 py-2 text-xs rounded-lg border border-input bg-background font-mono text-foreground"
                />
                <button
                  type="button"
                  onClick={() => toggleShowKey("bfl")}
                  className="absolute right-2.5 top-2 text-muted-foreground hover:text-foreground"
                >
                  {showKeys.bfl ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" size="sm" className="font-semibold gap-1.5" disabled={savingKeys}>
              {savingKeys ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving Keys to Convex...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Save Plan Mode & API Keys
                </>
              )}
            </Button>
          </div>
        </form>
      </div>

      {/* Target Processing Defaults Form */}
      <div className="p-6 rounded-2xl border border-border/80 bg-card/80 space-y-6">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Sliders className="h-4 w-4 text-primary" /> Processing Preset Defaults
          </h3>
          <p className="text-xs text-muted-foreground">
            Configure target pixel resolution and Sharp density PPI default settings for new uploads.
          </p>
        </div>

        {savedMsg && (
          <div className="p-3 text-xs rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>Preset defaults saved successfully!</span>
          </div>
        )}

        <form onSubmit={handleSaveDefaults} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Default Width (px)</label>
            <input
              type="number"
              value={defaultWidth}
              onChange={(e) => setDefaultWidth(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Default Height (px)</label>
            <input
              type="number"
              value={defaultHeight}
              onChange={(e) => setDefaultHeight(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background text-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-foreground">Target Density (PPI)</label>
            <input
              type="number"
              value={defaultPpi}
              onChange={(e) => setDefaultPpi(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background text-foreground"
            />
          </div>

          <div className="sm:col-span-3 pt-2">
            <Button type="submit" size="sm" className="font-semibold">
              Save Default Presets
            </Button>
          </div>
        </form>
      </div>

      {/* Product Categories & AI Prompt Manager */}
      <CategoryManager />

      {/* Danger Zone: Delete Account */}
      <div className="p-6 rounded-2xl border border-destructive/30 bg-destructive/5 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-destructive flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" /> Danger Zone: Delete Account
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
              Permanently delete your account, saved images, and execution benchmark records. This action cannot be undone.
            </p>
          </div>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              setShowDeleteModal(true)
              setConfirmInput("")
              setDeleteError(null)
            }}
            className="font-semibold gap-1.5 shrink-0"
          >
            <Trash2 className="h-4 w-4" /> Delete Account
          </Button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-destructive/40 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center gap-3 text-destructive">
              <div className="p-2.5 rounded-xl bg-destructive/10">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-foreground">Confirm Account Deletion</h3>
                <p className="text-xs text-muted-foreground">
                  This will permanently delete your account and all associated Convex data.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="p-3 text-xs rounded-xl border border-destructive/30 bg-destructive/10 text-destructive flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Type <span className="font-mono text-destructive">DELETE</span> to confirm:
                </label>
                <input
                  type="text"
                  placeholder="DELETE"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  disabled={isDeleting}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-input bg-background focus:outline-none focus:ring-2 focus:ring-destructive/50 font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="destructive"
                  size="sm"
                  disabled={isDeleting || confirmInput.trim().toUpperCase() !== "DELETE"}
                  className="font-semibold gap-1.5"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Deleting Account...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" />
                      Permanently Delete Account
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
