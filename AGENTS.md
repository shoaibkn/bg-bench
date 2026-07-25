<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->

## Project Context

This is an image manipulation and AI API cost-benchmarking web application. Users upload product images, configure target output dimensions/PPI, and route processing through specialized AI background-removal and generative shadow APIs to compare edge quality and fraction-of-a-cent costs.

## Tech Stack

- **Frontend:** Next.js (App Router), React, Tailwind CSS
- **Backend / DB / Real-time:** Convex (Database, Mutations, Actions, Storage, Scheduling)
- **Image Processing Engine:** Sharp (Node.js C++ library)
- **AI API Providers:** Fal.ai, Replicate, Photoroom

## Strict Architecture Rules

### 1. No Generative LLMs

Do **not** use or suggest OpenAI (DALL-E), Google Gemini (Imagen), or Anthropic Claude for background removal. This application strictly requires deterministic computer vision extraction models (e.g., Bria RMBG 2.0, U-2-Net) that return transparent PNGs with alpha channels.

### 2. The Convex Queue Pattern

Do not write long-running processing logic inside standard Next.js API routes (`/app/api/...`). All image processing MUST follow the Convex async queue pattern:

1. The Next.js client uploads the raw file directly to Convex Storage to get an ID.
2. The client calls a Convex Mutation to create a `pending` job in the database.
3. The Mutation schedules a background worker using `ctx.scheduler.runAfter`.
4. The background Convex Action fetches the AI API, runs `Sharp`, and updates the database with the result and precise cost.

### 3. Node.js Environment for Actions

Convex Actions run in a V8 isolate by default, which does not support the `Sharp` C++ binary. Any Convex Action handling image manipulation MUST include the `"use node";` directive at the absolute top of the file.

### 4. Client-Side Metadata Reading

Do not upload images to the server just to read their dimensions. The Next.js frontend MUST use the HTML5 `FileReader` and `Image` objects to extract the original width, height, and PPI locally before triggering the Convex upload.

### 5. Resolution & PPI Handling

- Users can input custom `targetWidth`, `targetHeight`, and `targetPpi`.
- Resizing is handled exclusively by `Sharp` using a background of `{ r: 255, g: 255, b: 255, alpha: 1 }`.
- PPI is enforced strictly via metadata injection: `.withMetadata({ density: targetPpi })`. Do not attempt to alter pixel density via upscaling.

### 6. The Model Registry

AI models are tracked in `lib/modelRegistry.ts`. Do not hardcode API calls to a single provider. The logic must intercept the requested `model.id` and route it accordingly:

- `type: "bg_removal"` routes to extraction endpoints (e.g., `fal-bria-2.0`).
- `type: "shadow_generation"` routes to generative relighting endpoints (e.g., `replicate-ic-light`).
