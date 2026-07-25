"use client"

import Image from "next/image"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { EmptyCard } from "@/components/empty-card"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"

interface UploadedFilesCardProps {
  uploadedFiles?: Array<{ _id: string; url?: string | null; name: string }>
}

export function UploadedFilesCard({ uploadedFiles: propFiles }: UploadedFilesCardProps) {
  const dbFiles = useQuery(api.files.listUploadedFiles)
  const files = propFiles ?? dbFiles ?? []

  return (
    <Card>
      <CardHeader>
        <CardTitle>Uploaded files</CardTitle>
        <CardDescription>View the uploaded files here</CardDescription>
      </CardHeader>
      <CardContent>
        {files.length > 0 ? (
          <ScrollArea className="pb-4">
            <div className="flex w-max space-x-2.5">
              {files.map((file) => (
                <div key={file._id} className="relative aspect-video w-64">
                  {file.url ? (
                    <Image
                      src={file.url}
                      alt={file.name}
                      fill
                      sizes="(min-width: 640px) 640px, 100vw"
                      loading="lazy"
                      className="rounded-md object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">
                      No Preview
                    </div>
                  )}
                </div>
              ))}
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        ) : (
          <EmptyCard
            title="No files uploaded"
            description="Upload some files to see them here"
            className="w-full"
          />
        )}
      </CardContent>
    </Card>
  )
}
