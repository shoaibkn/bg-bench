import {
  DEFAULT_PACKSHOT_PROMPT,
  FOOTWEAR_DEFAULT_PROMPT,
  APPAREL_DEFAULT_PROMPT,
  JEWELRY_DEFAULT_PROMPT,
  COSMETICS_DEFAULT_PROMPT,
  ELECTRONICS_DEFAULT_PROMPT,
} from "./appDefaultPrompts"

export interface DefaultCategory {
  slug: string
  name: string
  description: string
  prompt: string
}

export const APP_DEFAULT_CATEGORIES: DefaultCategory[] = [
  {
    slug: "general",
    name: "General Products",
    description: "Universal e-commerce product studio packshot background replacement.",
    prompt: DEFAULT_PACKSHOT_PROMPT,
  },
  {
    slug: "footwear",
    name: "Footwear & Shoes",
    description: "Tailored for shoes, sneakers, boots, sole textures, stitching, and ground contact points.",
    prompt: FOOTWEAR_DEFAULT_PROMPT,
  },
  {
    slug: "apparel",
    name: "Apparel & Clothing",
    description: "Optimized for flat lays, mannequins, hangers, fabric weave, seam stitching, and drape.",
    prompt: APPAREL_DEFAULT_PROMPT,
  },
  {
    slug: "jewelry",
    name: "Jewelry & Luxury",
    description: "Designed for rings, necklaces, watches, metallic luster, gemstone clarity, and soft highlights.",
    prompt: JEWELRY_DEFAULT_PROMPT,
  },
  {
    slug: "cosmetics",
    name: "Cosmetics & Skincare",
    description: "Targeted for bottles, jars, glass transparency, label legibility, and foil stamp details.",
    prompt: COSMETICS_DEFAULT_PROMPT,
  },
  {
    slug: "electronics",
    name: "Electronics & Gadgets",
    description: "Crafted for smartphones, laptops, audio gear, metallic bevels, and screen glass clarity.",
    prompt: ELECTRONICS_DEFAULT_PROMPT,
  },
]
