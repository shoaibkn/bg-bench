"use client"

import { useState, useEffect } from "react"
import { useQuery, useMutation } from "convex/react"
import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import {
  FolderKanban,
  RotateCcw,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
} from "lucide-react"

export function CategoryManager() {
  const categories = useQuery(api.categories.listCategories) || []
  const saveCategoryPrompt = useMutation(api.categories.saveCategoryPrompt)
  const resetCategoryToAppDefault = useMutation(api.categories.resetCategoryToAppDefault)
  const addCustomCategory = useMutation(api.categories.addCustomCategory)
  const deleteCategory = useMutation(api.categories.deleteCategory)

  const [expandedSlug, setExpandedSlug] = useState<string | null>("general")
  const [editedPrompts, setEditedPrompts] = useState<{ [slug: string]: string }>({})
  const [savingSlug, setSavingSlug] = useState<string | null>(null)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  // Add custom category modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [newCatName, setNewCatName] = useState("")
  const [newCatDesc, setNewCatDesc] = useState("")
  const [newCatPrompt, setNewCatPrompt] = useState("")
  const [isAdding, setIsAdding] = useState(false)

  useEffect(() => {
    if (categories.length > 0) {
      const promptMap: { [slug: string]: string } = {}
      categories.forEach((cat) => {
        promptMap[cat.slug] = cat.prompt
      })
      setEditedPrompts(promptMap)
    }
  }, [categories])

  const showNotification = (msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg(null), 3000)
  }

  const handleSavePrompt = async (slug: string) => {
    const promptToSave = editedPrompts[slug]
    if (!promptToSave) return

    setSavingSlug(slug)
    try {
      await saveCategoryPrompt({ slug, prompt: promptToSave })
      showNotification(`Saved user default prompt for "${slug}"`)
    } catch (err: any) {
      alert(err.message || "Failed to save prompt")
    } finally {
      setSavingSlug(null)
    }
  }

  const handleResetToAppDefault = async (slug: string, appDefaultPrompt: string) => {
    setSavingSlug(slug)
    try {
      await resetCategoryToAppDefault({ slug })
      setEditedPrompts((prev) => ({ ...prev, [slug]: appDefaultPrompt }))
      showNotification(`Reset "${slug}" prompt to built-in App Default`)
    } catch (err: any) {
      alert(err.message || "Failed to reset prompt")
    } finally {
      setSavingSlug(null)
    }
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim() || !newCatPrompt.trim()) return

    setIsAdding(true)
    try {
      await addCustomCategory({
        name: newCatName,
        description: newCatDesc,
        prompt: newCatPrompt,
      })
      showNotification(`Created custom category "${newCatName}"`)
      setShowAddModal(false)
      setNewCatName("")
      setNewCatDesc("")
      setNewCatPrompt("")
    } catch (err: any) {
      alert(err.message || "Failed to add category")
    } finally {
      setIsAdding(false)
    }
  }

  const handleDeleteCustomCat = async (slug: string, name: string) => {
    if (!confirm(`Are you sure you want to delete custom category "${name}"?`)) return

    try {
      await deleteCategory({ slug })
      showNotification(`Deleted custom category "${name}"`)
    } catch (err: any) {
      alert(err.message || "Failed to delete category")
    }
  }

  return (
    <div className="p-6 rounded-2xl border border-border/80 bg-card/80 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-primary" /> Product Categories & AI Prompts
          </h3>
          <p className="text-xs text-muted-foreground">
            Manage category-specific AI prompts for background removal and studio packshot generation.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowAddModal(true)}
          className="font-semibold gap-1.5 shrink-0"
        >
          <Plus className="h-4 w-4" /> Add Product Category
        </Button>
      </div>

      {toastMsg && (
        <div className="p-3 text-xs rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Category List Accordion / Card View */}
      <div className="space-y-3">
        {categories.map((cat) => {
          const isExpanded = expandedSlug === cat.slug
          const currentPrompt = editedPrompts[cat.slug] ?? cat.prompt
          const isModified = currentPrompt !== cat.prompt

          return (
            <div
              key={cat.slug}
              className={`rounded-xl border transition-all ${
                isExpanded
                  ? "border-primary/40 bg-background/80 shadow-sm"
                  : "border-border/60 bg-background/40 hover:border-border"
              }`}
            >
              {/* Category Card Header */}
              <div
                onClick={() => setExpandedSlug(isExpanded ? null : cat.slug)}
                className="p-4 flex items-center justify-between cursor-pointer select-none"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-foreground">{cat.name}</span>
                      {cat.isUserOverridden ? (
                        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold border border-primary/20">
                          User Default (Customized)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-muted text-muted-foreground text-[10px] font-medium">
                          App Default
                        </span>
                      )}
                      {cat.isCustom && (
                        <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-500 text-[10px] font-bold border border-purple-500/20">
                          Custom Category
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{cat.description}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {cat.isCustom && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteCustomCat(cat.slug, cat.name)
                      }}
                      className="h-8 w-8 text-muted-foreground hover:text-destructive"
                      title="Delete Custom Category"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
              </div>

              {/* Category Prompt Editor Body */}
              {isExpanded && (
                <div className="p-4 pt-0 space-y-4 border-t border-border/40">
                  <div className="space-y-2 pt-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Active AI Studio Prompt:
                      </label>
                      <div className="flex items-center gap-2">
                        {cat.isUserOverridden && (
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => handleResetToAppDefault(cat.slug, cat.appDefaultPrompt)}
                            disabled={savingSlug === cat.slug}
                            className="h-6 gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Reset to App Default
                          </Button>
                        )}
                      </div>
                    </div>

                    <textarea
                      value={currentPrompt}
                      onChange={(e) =>
                        setEditedPrompts((prev) => ({ ...prev, [cat.slug]: e.target.value }))
                      }
                      rows={8}
                      className="w-full rounded-lg border border-input bg-background p-3 font-mono text-xs leading-relaxed text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <p className="text-[11px] text-muted-foreground">
                      {cat.isUserOverridden
                        ? "Using your custom saved User Default prompt."
                        : "Using built-in system App Default prompt."}
                    </p>

                    <Button
                      size="sm"
                      onClick={() => handleSavePrompt(cat.slug)}
                      disabled={savingSlug === cat.slug || (!isModified && cat.isUserOverridden)}
                      className="font-semibold gap-1.5"
                    >
                      <Save className="h-4 w-4" />
                      Set as My Default Prompt
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Add Custom Category Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-card border border-border/80 rounded-2xl shadow-2xl overflow-hidden p-6 space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-primary" /> Add New Product Category
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Category Name</label>
                <input
                  type="text"
                  placeholder="e.g. Eyewear & Sunglasses"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Sunglasses, optical frames, lens reflections..."
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">Category AI Studio Prompt</label>
                <textarea
                  placeholder="Write prompt instructions tailored to this product line..."
                  value={newCatPrompt}
                  onChange={(e) => setNewCatPrompt(e.target.value)}
                  rows={6}
                  required
                  className="w-full px-3 py-2 text-xs rounded-lg border border-input bg-background font-mono leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isAdding} className="font-semibold gap-1.5">
                  <Plus className="h-4 w-4" /> Create Category
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
