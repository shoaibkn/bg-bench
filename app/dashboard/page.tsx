"use client"

import { useState } from "react"
import { Header } from "@/components/header"
import { Sidebar } from "@/components/sidebar"
import MainView from "./components/main-view"
import GalleryView from "./components/gallery-view"
import BenchmarksView from "./components/benchmarks-view"
import BillingView from "./components/billing-view"
import SettingsView from "./components/settings-view"

export default function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeView, setActiveView] = useState("workbench")

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Fixed Header */}
      <Header
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        activeView={activeView}
        setActiveView={setActiveView}
      />

      {/* Main SaaS Body Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Collapsible Left Sidebar */}
        <Sidebar
          sidebarOpen={sidebarOpen}
          activeView={activeView}
          setActiveView={setActiveView}
        />

        {/* Inner Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {activeView === "workbench" && <MainView />}
          {activeView === "gallery" && <GalleryView />}
          {activeView === "benchmarks" && <BenchmarksView />}
          {activeView === "billing" && <BillingView />}
          {activeView === "settings" && <SettingsView />}
        </main>
      </div>
    </div>
  )
}

