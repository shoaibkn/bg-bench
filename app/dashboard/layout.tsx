"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { authClient } from "@/lib/auth-client"
import { Loader2 } from "lucide-react"

import { WorkbenchProvider } from "@/lib/workbenchStore"

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { data: session, isPending } = authClient.useSession()
  const router = useRouter()

  useEffect(() => {
    if (!isPending && (!session?.user || session?.user?.emailVerified === false)) {
      router.push("/")
    }
  }, [session, isPending, router])

  if (isPending) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background text-muted-foreground gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="text-sm font-medium">Authenticating SaaS Session...</span>
      </div>
    )
  }

  if (!session?.user || session?.user?.emailVerified === false) {
    return null
  }

  return (
    <WorkbenchProvider>
      <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-primary selection:text-primary-foreground">
        {children}
      </div>
    </WorkbenchProvider>
  )
}

