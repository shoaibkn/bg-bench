import { Shell } from "@/components/shell"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ConvexFileUpload } from "./convex-file-upload"

export default function MainView() {
  return (
    <Shell className="col-span-6 px-6">
      <Card>
        <CardHeader>
          <CardTitle>Image Upload</CardTitle>
        </CardHeader>
        <CardContent>
          <ConvexFileUpload />
        </CardContent>
      </Card>
    </Shell>
  )
}
