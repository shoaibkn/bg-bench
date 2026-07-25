"use client"

import { authClient } from "@/lib/auth-client"

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return <div>Loading...</div>
  }

  if (!session?.user) {
    return <div>Not logged in</div>
  }

  return <main>{children}</main>
}
