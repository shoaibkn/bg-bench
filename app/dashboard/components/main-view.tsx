import { Shell } from "@/components/shell"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { ConvexFileUpload } from "./convex-file-upload"

export default function MainView() {
  return (
    <Shell className="col-span-6 px-6">
      <Card>
        <CardHeader>
          <CardTitle>AI Background Removal &amp; Shadow Benchmarking</CardTitle>
          <CardDescription>
            Upload product images, configure solid HTML background colors, shadow modes, and compare AI model providers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ConvexFileUpload />
        </CardContent>
      </Card>
    </Shell>
  )
}
