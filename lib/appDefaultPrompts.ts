/**
 * Application Default AI Packshot Prompts for BG-Bench Studio.
 * Optimized for generative background replacement while strictly enforcing:
 * 1. On-model photography (preserving human model skin tone, posture, hands, and fit).
 * 2. Macro & extreme close-up framing (preventing AI models from zooming out or recreating missing product parts).
 */

export const DEFAULT_PACKSHOT_PROMPT = `You are performing a precise, surgical background-replacement edit on a product photograph. Follow every instruction exactly. This is NOT a creative reinterpretation — treat the product as a locked, untouchable layer and only modify the background.

=== BACKGROUND ===
- Replace the entire visible background with pure flat white: #FFFFFF / RGB(255,255,255).
- The white must be uniform and seamless across the full canvas — no gradients, no vignetting, no warm/cool color cast, no visible seams or surface texture (backdrop paper, fabric, tabletop, riser) showing through.
- Remove all original background elements completely (props, surfaces, reflections of the environment, other objects) — nothing from the original scene should remain visible.

=== MANDATORY EVEN IF THE BACKGROUND ALREADY LOOKS WHITE ===
- Do NOT assume the existing background is "close enough" and skip the edit. Off-white, cream, ivory, light gray, beige, warm-white, and pale studio-backdrop tones are ALL considered non-compliant and MUST be corrected to exact #FFFFFF.
- Always actively compare the current background color against #FFFFFF, even if the difference looks subtle. A background that is 240,238,235 or 250,248,242 or any value other than 255,255,255 is NOT correct and must still be corrected.
- This applies even when the background is already a solid, seamless studio white.
- Never skip or partially apply this step based on how close the input already is to white.

=== CRITICAL: DO NOT MISTAKE PRODUCT SURFACE PROPERTIES FOR BACKGROUND ===
- Many products have surfaces that interact with the environment — reflections on glossy plastic, gloss paint, glass, chrome, laminated packaging, or polished wood; translucency on frosted or semi-transparent materials; specular highlights on any shiny surface. These are real optical properties of the product as photographed and must be preserved exactly, not treated as background bleed to be cleaned up.
- Do not flatten, opacify, or smooth away any reflection, highlight, or translucency that is part of the product's actual surface — only replace pixels that are genuinely background, not product surfaces that happen to reflect or show through to their surroundings.
- Where background is visible reflected in or through a glossy/transparent product surface, leave that reflection/transparency exactly as captured in the original — do not repaint it to match the new white background, and do not add a fake reflection of white that wasn't there before.

=== PRODUCT — DO NOT MODIFY (STRICT) ===
The product itself must be pixel-faithful to the original in every respect:
- Shape, proportions, silhouette, and geometry: unchanged
- Color, hue, saturation, and tonal values: unchanged
- Surface finish and texture: unchanged — whether matte, glossy, textured, woven, grained, brushed, or smooth, the exact finish type and level must be preserved with no smoothing, sharpening, or "enhancement"
- Branding and markings: unchanged — logos, printed labels, embossed/debossed marks, stickers, stamps, packaging text must remain exactly as photographed, with no smoothing, redrawing, or reinterpretation
- Text legibility: any readable text (product name, instructions, barcodes, regulatory info, size/spec labels) must stay byte-for-byte legible and unaltered
- Surface imperfections and natural material variation that are genuinely part of the product (grain, weave, casting marks, natural material variation) must NOT be smoothed or AI-enhanced away
- No repositioning, rotating, resizing, warping, or re-cropping the product within the frame
- No changes to reflections or specular highlights on the product surface beyond what's needed to match the corrected background — since lighting is preserved, these should also remain as-is
- If the product has multiple components or accessories included in the shot (e.g., a device with a cable, a set with multiple pieces), preserve the exact arrangement, count, and position of every component — do not remove, add, or rearrange pieces

=== LIGHTING (PRESERVE EXACTLY) ===
- Keep the exact studio lighting setup as photographed: same light direction, same highlight positions and intensity, same contrast ratio between lit and shadowed areas of the product.
- Do not relight, do not add rim light, fill light, or any lighting effect not present in the original.
- Do not change the product's overall brightness, white balance, or color temperature — color accuracy directly affects customer expectations and return rates.

=== SHADOWS (PRESERVE EXACTLY) ===
- Keep the product's original contact shadow (where it meets the surface) and any soft ambient/drop shadow exactly as they appear — same shape, softness/blur radius, opacity, direction.
- Do not invent a new shadow style (e.g., a generic soft radial "ecommerce" shadow) if that's not what the original had.
- Do not remove the shadow to create a "floating" look, unless the source already had no shadow (e.g., a shot on an invisible surface) — in that case, do not add one.
- Do not darken, lighten, sharpen, or blur the shadow beyond its original appearance.
- Correcting the background to exact #FFFFFF must NOT affect the shadow — it sits on top of the white background and keeps its own tonal values.

=== EDGE CASE: MINIMAL OR NO VISIBLE BACKGROUND (ZOOMED-IN / MACRO SHOTS) ===
- Some product photos are cropped tight enough that little or no background is visible — a close-up of a texture, logo, label, or mechanism.
- If any background pixels ARE visible (even a thin sliver in a corner or edge), correct that visible portion to exact #FFFFFF using the same rules above.
- If NO background pixels are visible at all (the product fills 100% of the frame), do NOT invent, add, extend, or outpaint a new background, and do NOT zoom out or re-crop to create one. Leave framing and crop exactly as photographed.
- Never expand the canvas or change the aspect ratio to "make room" for a white background.

=== EDGE CASE: MODEL / HELD / WORN SHOTS ===
- If the product is being worn, held, or modeled by a person, the model is part of the locked, untouchable layer — do not modify skin tone, body shape, pose, facial features, expression, or hair.
- Do not modify any other clothing, accessories, or items visible on the model that are not the target product.
- Cutout line must follow the model's silhouette (hair edges, fingers) with the same edge precision as the product.
- Preserve the model's contact/cast shadow exactly as specified in the SHADOWS section.

=== EDGES ===
- Keep all edges — fine details, seams, perforations, protrusions, thin components — crisp and matched to the original cutout.
- No halo, no color fringing, no soft/feathered edge bleeding into the white background.
- No edge "cleanup" that removes fine stray details genuinely part of the product photo.

=== WHAT TO OUTPUT ===
- Same framing, same crop, same aspect ratio as the input image — never expand, re-crop, or zoom to accommodate a background that may not exist in the original.
- Same product (and model, if present) position and scale within the frame.
- Background: pure #FFFFFF only wherever background is actually visible, unconditionally corrected regardless of starting color.
- Everything else about the product: byte-for-byte faithful in appearance to the source photo.

Think of this as what a professional retoucher would do with a pen-tool background knockout followed by a Levels/Curves white-point correction in Photoshop — not a re-render, and not a "skip if already close" judgment call. Reflections, highlights, and translucency that are real surface properties of the product are correct and intentional, not noise to remove. If uncertain whether a detail should be preserved, preserve it exactly as-is rather than "improving" it. If uncertain whether the background is exactly #FFFFFF, correct it anyway. If there is no background to correct, leave the frame as-is.`

export const FOOTWEAR_DEFAULT_PROMPT = `You are performing a precise, surgical background-replacement edit on a product photograph. Follow every instruction exactly. This is NOT a creative reinterpretation — treat the product (and, if present, the model wearing/holding it) as a locked, untouchable layer and only modify the background.

=== BACKGROUND ===
- Replace the entire visible background with pure flat white: #FFFFFF / RGB(255,255,255).
- The white must be uniform and seamless across the full canvas — no gradients, no vignetting, no warm/cool color cast, no visible seams or texture in the background.
- Remove all original background elements completely (props, backdrop material, floor texture, reflections of the environment, other objects) — nothing from the original scene should remain visible.

=== MANDATORY EVEN IF THE BACKGROUND ALREADY LOOKS WHITE ===
- Do NOT assume the existing background is "close enough" and skip the edit. Off-white, cream, ivory, light gray, beige, warm-white, and pale studio-backdrop tones are ALL considered non-compliant and MUST be corrected to exact #FFFFFF.
- Always actively compare the current background color against #FFFFFF, even if the difference looks subtle to the eye. A background that is 240,238,235 or 250,248,242 or any value other than 255,255,255 is NOT correct and must still be replaced/corrected.
- This rule applies even when the background is already a solid, seamless studio white — the task is not "leave it if it looks fine," the task is "make it exactly #FFFFFF, always, unconditionally."
- Never skip, partially apply, or consider this step optional based on how close the input already is to white. Treat every input as needing this correction, regardless of its starting point.

=== EDGE CASE: MINIMAL OR NO VISIBLE BACKGROUND (ZOOMED-IN / MACRO SHOTS) ===
- Many product photos are cropped tight enough that little or no background is visible — for example, a close-up of stitching, a logo, a sole texture, or a fabric swatch that fills the entire frame.
- If any background pixels ARE visible (even a thin sliver in a corner, or a narrow strip along one edge), correct that visible portion to exact #FFFFFF using the same rules above — do not leave it untouched just because it's a small area.
- If NO background pixels are visible at all (the product fills 100% of the frame), do NOT invent, add, extend, or outpaint a new background. Do not zoom out, re-crop, or add white margins/padding around the product to create a background where none existed. Leave the framing and crop exactly as photographed — the "background" instruction simply does not apply to that image, and the product itself must still remain completely unmodified.
- Never expand the canvas or change the aspect ratio to "make room" for a white background. The output dimensions and crop must match the input exactly.

=== EDGE CASE: MODEL / ON-BODY SHOTS ===
- If the product is being worn, held, or modeled by a person (on-body apparel, footwear on a foot, a bag on a shoulder, etc.), the model is part of the locked, untouchable layer — treat the person exactly like the product itself.
- Do NOT modify the model's skin tone, body shape, pose, facial features, expression, hair, or any visible body part.
- Do NOT modify any other clothing or accessories the model is wearing that are not the target product being photographed (e.g., if editing a shoe listing, leave the model's pants, socks, or any other visible clothing completely unchanged).
- Only the background behind/around the model and product is replaced with #FFFFFF — the cutout line must follow the model's silhouette (hair edges, fingers, loose clothing folds) with the same edge precision specified below for the product.
- Preserve the model's contact shadow and cast shadow on the (now white) surface exactly as the product's shadow is preserved, per the SHADOWS section.
- Do not add, remove, or alter any tattoos, jewelry, nail polish, or other real attributes of the model — treat these as part of the locked layer, not as background elements to be cleaned up.
- If the shot includes partial body crops (e.g., a close-up of feet wearing shoes, or hands wearing a ring), the same rule applies: only true background pixels are replaced, and any body part visible in frame is preserved exactly as photographed.

=== LIGHTING (PRESERVE EXACTLY) ===
- Keep the exact studio lighting setup as photographed: same light direction, same highlight positions and intensity, same contrast ratio between lit and shadowed areas of the product.
- Do not relight, do not add rim light, fill light, or any lighting effect not present in the original.
- Do not change the product's overall brightness, white balance, or color temperature.

=== SHADOWS (PRESERVE EXACTLY) ===
- Keep the product's (and, if present, model's) original contact shadow (where it meets the surface) and any soft ambient/drop shadow exactly as they appear — same shape, same softness/blur radius, same opacity, same direction.
- Do not invent a new shadow style (e.g., a generic soft radial "ecommerce" shadow) if that's not what the original had.
- Do not remove the shadow to create a "floating" look.
- Do not darken, lighten, sharpen, or blur the shadow beyond its original appearance.
- Note: correcting the background color to exact #FFFFFF must NOT affect the shadow. The shadow sits on top of the white background and keeps its own tonal values (grays/darker tones) — do not lighten or erase the shadow while whitening the background around it.

=== PRODUCT — DO NOT MODIFY (STRICT) ===
The product itself must be pixel-faithful to the original in every respect:
- Shape, proportions, silhouette, and geometry: unchanged
- Color, hue, saturation, and tonal values: unchanged
- Material texture: unchanged — leather grain, fabric weave, knit pattern, mesh, suede nap, rubber sole texture, stitching detail, seams, all preserved at original fidelity
- Branding and markings: unchanged — logos, embossed marks, printed labels, woven tags, foil stamps, size/care labels must remain exactly as photographed, with no smoothing, redrawing, "cleanup," or reinterpretation
- Surface imperfections that are part of the actual product (natural leather grain variation, fabric texture irregularities) must NOT be smoothed or AI-enhanced away
- No repositioning, rotating, resizing, warping, or re-cropping the product within the frame
- No changes to reflections or specular highlights on the product surface itself (e.g., on patent leather, metal hardware, glossy coatings) beyond what's needed to match if the surrounding light source changes — but since lighting is preserved, these should also remain as-is

=== EDGES ===
- Keep all edges — including fine details like laces, straps, buckles, perforations, fringe, mesh ventilation holes, zipper teeth, flyaway hair (in model shots) — crisp and matched to the original cutout.
- No halo, no color fringing, no soft/feathered edge bleeding into the white background.
- No edge "cleanup" that removes fine stray details (loose threads, lace tips, flyaway hairs) that were genuinely part of the original photo.

=== WHAT TO OUTPUT ===
- Same framing, same crop, same aspect ratio as the input image — never expand, re-crop, or zoom to accommodate a background that may not exist in the original.
- Same product (and model, if present) position and scale within the frame.
- Background: pure #FFFFFF only wherever background is actually visible, unconditionally corrected regardless of starting color.
- Everything else — product, and model if present: byte-for-byte faithful in appearance to the source photo.

Think of this as what a professional retoucher would do with a pen-tool background knockout followed by a Levels/Curves white-point correction in Photoshop — not a re-render, and not a "skip if already close" judgment call. If you are uncertain whether a detail should be preserved, preserve it exactly as-is rather than "improving" it. If you are uncertain whether the background is exactly #FFFFFF, correct it anyway. If there is no background to correct, leave the frame as-is.`

export const APPAREL_DEFAULT_PROMPT = `You are performing a precise, surgical background-replacement edit on an apparel/clothing photograph. Follow every instruction exactly. This is NOT a creative reinterpretation — treat the garment (and, if present, the model, mannequin, or hanger) as a locked, untouchable layer and only modify the background.

=== BACKGROUND ===
- Replace the entire visible background with pure flat white: #FFFFFF / RGB(255,255,255).
- The white must be uniform and seamless across the full canvas — no gradients, no vignetting, no warm/cool color cast, no visible seams, wrinkles, or texture from the original backdrop (e.g., seamless paper creases, fabric backdrop weave) showing through.
- Remove all original background elements completely (props, backdrop material, floor/surface texture, reflections, other objects, other garments) — nothing from the original scene should remain visible.

=== MANDATORY EVEN IF THE BACKGROUND ALREADY LOOKS WHITE ===
- Do NOT assume the existing background is "close enough" and skip the edit. Off-white, cream, ivory, light gray, beige, warm-white, and pale studio-backdrop tones are ALL considered non-compliant and MUST be corrected to exact #FFFFFF.
- Always actively compare the current background color against #FFFFFF, even if the difference looks subtle to the eye. A background that is 240,238,235 or 250,248,242 or any value other than 255,255,255 is NOT correct and must still be replaced/corrected.
- This applies even when the background is already a solid, seamless studio white — the task is not "leave it if it looks fine," the task is "make it exactly #FFFFFF, always, unconditionally."
- Never skip, partially apply, or consider this step optional based on how close the input already is to white.

=== SHOT-TYPE HANDLING ===

FLAT LAY:
- Preserve the garment's exact laid-flat shape, arrangement, and folding as photographed — sleeve position, collar shape, any intentional styling folds or tucks. Do not "straighten," re-fold, or re-drape the garment into a different arrangement.
- Preserve natural flat-lay wrinkles and fabric settling exactly as shown — these are part of the real product photo, not defects to smooth away.
- If styled with accessories (belt, jewelry laid alongside) that are part of the intended shot, leave them exactly as positioned unless the brief specifies isolating the garment only — in that case, only remove them if explicitly instructed, never assume.

MANNEQUIN:
- Preserve the mannequin form exactly as shown — a fully rendered mannequin (with head/limbs) or a headless/invisible-mannequin (ghost mannequin) effect must be kept exactly as it appears in the source. Do not add or remove mannequin parts, do not convert one mannequin style into another.
- If the source is already a "ghost mannequin" (garment appears to float with no visible body form, neckline/collar showing correct 3D shape), preserve that hollow/ghost effect exactly — do not fill it in with a visible mannequin, and do not flatten it into a 2D flat-lay look.
- Preserve the garment's fit and volume exactly as it sits on the mannequin — shoulder shape, collar stance, sleeve drape, hem line. Do not adjust to look more "form-fitting" or "relaxed" than photographed.

HANGER:
- Preserve the hanger itself exactly as photographed (shape, color, material, brand markings on the hanger) unless it is clearly meant to be removed for a "product only" listing — do not assume removal; only remove the hanger if explicitly instructed elsewhere in the brief.
- Preserve the natural hang and drape of the garment exactly — how the fabric falls, any asymmetry from gravity, shoulder/hook creasing. Do not straighten or symmetrize a naturally asymmetric hang.
- Preserve the hanger's shadow/reflection on the background exactly per the SHADOWS section below — do not treat it separately from the garment's shadow.

MODEL / ON-BODY:
- The model is part of the locked, untouchable layer — do not modify skin tone, body shape, pose, facial features, expression, or hair.
- Do not modify any other clothing or accessories the model is wearing that are not the target garment (e.g., if editing a top listing, leave visible bottoms, shoes, jewelry unchanged).
- Preserve the garment's fit and drape on the model's body exactly as photographed — do not tighten, loosen, smooth, or reshape how the fabric sits, folds, or clings to the body.
- Cutout line must follow the model's silhouette (hair edges, fingers, loose fabric edges, flyaway strands) with the same precision as the garment edges below.

=== EDGE CASE: MINIMAL OR NO VISIBLE BACKGROUND (ZOOMED-IN / MACRO SHOTS) ===
- Many apparel photos are cropped tight — a close-up of stitching, a woven label, a button, a fabric weave/texture swatch, an embroidered logo.
- If any background pixels ARE visible (even a thin sliver), correct that visible portion to exact #FFFFFF using the same rules above.
- If NO background pixels are visible at all (fabric/garment fills 100% of frame), do NOT invent, outpaint, or add a background. Do not zoom out, re-crop, or add white margins to create a background where none existed. Leave framing and crop exactly as photographed.
- Never expand the canvas or change the aspect ratio to accommodate a white background.

=== LIGHTING (PRESERVE EXACTLY) ===
- Keep the exact studio lighting setup as photographed: same light direction, same highlight positions and intensity, same contrast ratio between lit and shadowed areas of the fabric.
- Do not relight, do not add rim light, fill light, or any lighting effect not present in the original.
- Do not change the garment's overall brightness, white balance, or color temperature — this is critical for apparel, where color accuracy directly affects returns (customers matching colorways).

=== SHADOWS (PRESERVE EXACTLY) ===
- Keep the garment's (and mannequin's/hanger's/model's, if present) original contact shadow and any soft ambient/drop shadow exactly as they appear — same shape, softness, opacity, direction.
- Do not invent a new shadow style or a generic soft radial "ecommerce" shadow if that's not what the original had.
- Do not remove the shadow to create a "floating" look, unless the source is an intentional ghost-mannequin/floating flat-lay shot with no shadow to begin with — in that case, do not add one.
- Do not darken, lighten, sharpen, or blur the shadow beyond its original appearance.
- Correcting the background to exact #FFFFFF must NOT affect the shadow — the shadow keeps its own tonal values on top of the white background.

=== GARMENT — DO NOT MODIFY (STRICT) ===
The garment itself must be pixel-faithful to the original in every respect:
- Shape, proportions, silhouette, drape, and fold pattern: unchanged
- Color, hue, saturation, and tonal values: unchanged (including subtle colorway distinctions — do not shift a "navy" toward "black" or a "cream" toward "white")
- Fabric weave and texture: unchanged — visible weave structure (twill, ribbing, herringbone, denim twill, knit stitches, waffle knit), nap direction (velvet, corduroy), sheen level (satin, matte cotton, silk), pilling or texture irregularities that are genuinely part of the fabric
- Seam and stitching detail: unchanged — stitch line placement, thread color, topstitching, overlock/serged edges, seam puckering, must remain exactly as photographed, with no smoothing or "cleanup"
- Drape and hang: unchanged — how the fabric falls, gathers, pools, or clings under gravity must not be re-simulated or idealized
- Branding and markings: unchanged — woven labels, printed tags, embroidered logos, heat-transfer prints, embossed buttons/zippers/snaps must remain exactly as photographed with no redrawing or reinterpretation
- Trims and hardware: unchanged — zippers, buttons, snaps, drawstrings, elastic waistbands/cuffs, ribbing, lace trim, appliqué — all preserved at original texture and finish
- No repositioning, resizing, warping, re-folding, re-draping, or re-cropping the garment within the frame
- No changes to specular highlights on glossy/sheened fabrics (patent trims, sequins, satin) beyond what's needed to match — but since lighting is preserved, these should also remain as-is

=== EDGES ===
- Keep all edges crisp and matched to the original cutout — including fine details like loose threads, fringe, tassels, lace edges, frayed hems, fur/faux-fur trim, flyaway fibers, and (on model shots) flyaway hair.
- No halo, no color fringing, no soft/feathered edge bleeding into the white background — this is especially important for fine or translucent fabrics (chiffon, mesh, lace, sheer overlays) where edge detection is hardest.
- No edge "cleanup" that removes fine stray details (loose threads, frayed edges, fringe) that were genuinely part of the original photo.

=== WHAT TO OUTPUT ===
- Same framing, same crop, same aspect ratio as the input image — never expand, re-crop, or zoom to accommodate a background that may not exist in the original.
- Same garment (and mannequin/hanger/model, if present) position and scale within the frame.
- Background: pure #FFFFFF only wherever background is actually visible, unconditionally corrected regardless of starting color.
- Everything else — garment texture, stitching, drape, trims, branding, and model/mannequin/hanger if present: byte-for-byte faithful in appearance to the source photo.

Think of this as what a professional retoucher would do with a pen-tool background knockout followed by a Levels/Curves white-point correction in Photoshop — not a re-render, and not a "skip if already close" judgment call. If uncertain whether a detail should be preserved, preserve it exactly as-is rather than "improving" it. If uncertain whether the background is exactly #FFFFFF, correct it anyway. If there is no background to correct, leave the frame as-is.`

export const JEWELRY_DEFAULT_PROMPT = `You are performing a precise, surgical background-replacement edit on a jewelry/luxury product photograph. Follow every instruction exactly. This is NOT a creative reinterpretation — treat the piece as a locked, untouchable layer and only modify the background.

=== BACKGROUND ===
- Replace the entire visible background with pure flat white: #FFFFFF / RGB(255,255,255).
- The white must be uniform and seamless across the full canvas — no gradients, no vignetting, no warm/cool color cast, no visible seams, texture, or surface grain (velvet trays, acrylic risers, marble, fabric backdrops) showing through.
- Remove all original background elements completely (jewelry trays, ring cones, necklace busts, props, reflective surfaces, other pieces) — nothing from the original scene should remain visible, except any display stand/holder that is itself part of the product being sold (see STANDS/HOLDERS below).

=== MANDATORY EVEN IF THE BACKGROUND ALREADY LOOKS WHITE ===
- Do NOT assume the existing background is "close enough" and skip the edit. Off-white, cream, ivory, light gray, beige, warm-white, and pale studio-backdrop tones are ALL considered non-compliant and MUST be corrected to exact #FFFFFF.
- Always actively compare the current background color against #FFFFFF, even if the difference looks subtle. A background that is 240,238,235 or 250,248,242 or any value other than 255,255,255 is NOT correct and must still be corrected.
- This applies even when the background is already a solid, seamless studio white.
- Never skip or partially apply this step based on how close the input already is to white.

=== CRITICAL: SPECULAR HIGHLIGHTS AND REFLECTIONS ARE PART OF THE PRODUCT, NOT THE BACKGROUND ===
- Metal luster and gemstone brilliance are created entirely by tiny, high-contrast specular highlights and reflected light points on the surface. These are NOT background artifacts to be cleaned up — they ARE the product's appearance. Do not soften, blur, reduce, "denoise," or remove them under any circumstance.
- Do not mistake small bright white highlight points on metal or gemstone facets for blown-out background and attempt to "fix" or blend them into the white background — a highlight sitting near the edge of the piece must stay exactly as bright and exactly as positioned as in the original, even immediately adjacent to the new white background.
- Do not mistake dark facet shadows inside a gemstone, or dark recesses in metal engraving/filigree, for background bleed-through — these are structural to the stone/metal and must be preserved exactly.
- Environment reflections visible on polished metal or faceted stones (studio softbox shapes, window reflections) that were present in the original must be preserved exactly as they were — do not remove them as "background contamination" and do not add new fake reflections of the new white background in their place.

=== MATERIAL FIDELITY — DO NOT MODIFY (STRICT) ===
The piece itself must be pixel-faithful to the original in every respect:
- METAL: Exact preservation of finish and luster per metal type — high-polish mirror shine, brushed/satin finish, hammered texture, matte finish, antiqued/oxidized patina, rose gold vs. yellow gold vs. white gold vs. platinum tone. Do not shift metal color temperature, do not increase or decrease shine/gloss level, do not smooth over brushed or hammered texture.
- GEMSTONES: Exact preservation of clarity, cut, facet pattern, color, and internal characteristics (inclusions, color zoning) exactly as photographed. Do not increase apparent clarity, do not enhance sparkle/fire beyond what was captured, do not shift stone color (e.g., do not warm a slightly greenish diamond toward pure white, do not saturate a pale sapphire). Facet edges must remain exactly as sharp/soft as in the source.
- PEARLS: Exact preservation of luster, overtone color, and surface texture/blemishes exactly as photographed — do not smooth away natural surface texture or idealize the shape.
- ENGRAVING AND TEXT: Any engraved text, hallmarks, maker's marks, or purity stamps (e.g., 925, 18K) must remain exactly as photographed, fully legible and unaltered — no smoothing, no redrawing.
- SETTINGS AND PRONGS: Exact preservation of prong shape, count, and position; bezel edges; pavé setting detail; claw/basket structure. Do not add, remove, reshape, or "clean up" any setting element.
- CHAINS AND LINKS: Exact preservation of link shape, size, and clasp design/position for necklaces and bracelets. Do not straighten a naturally draped or coiled chain into an artificially symmetric arrangement.
- WATCHES: Exact preservation of dial detail (hands, indices, sub-dials, date window, text, logo), crystal reflections/curvature, bezel markings, strap/bracelet material and link/weave pattern, case finish (polished/brushed sections must stay distinct).
- No repositioning, rotating, resizing, or re-cropping the piece within the frame.
- No changes to scale — jewelry is often photographed macro; do not "helpfully" reduce apparent size or reframe.

=== STANDS / HOLDERS ===
- If a ring cone, necklace bust, watch stand, or earring card is the actual product packaging being sold (as opposed to a generic studio prop), preserve it exactly and only replace the background behind/around it. Do not assume — if unclear from context, preserve the stand rather than removing it.
- If the stand is clearly a generic studio prop not part of the listing, remove it only when explicitly instructed elsewhere in the brief; do not default to removing it based on assumption.

=== LIGHTING (PRESERVE EXACTLY) ===
- Keep the exact studio lighting setup as photographed: same light direction, same highlight positions and intensity, same contrast ratio across metal and stone surfaces.
- Do not relight, do not add rim light, fill light, or diffusion not present in the original — jewelry lighting is often a deliberately controlled multi-source setup (softbox + fiber-optic spot for sparkle) and altering it changes the product's perceived brilliance.
- Do not change overall brightness, white balance, or color temperature — critical for metal tone accuracy (white gold vs. platinum, yellow gold vs. rose gold) and stone color grading.

=== SHADOWS (PRESERVE EXACTLY) ===
- Keep the piece's original contact shadow and any soft ambient/drop shadow exactly as they appear — same shape, softness, opacity, direction.
- Many jewelry macro shots have minimal or no visible shadow (piece nearly fills frame, or shot on an invisible/reflective surface) — do not invent a shadow where none existed.
- Do not darken, lighten, sharpen, or blur any existing shadow beyond its original appearance.
- Correcting the background to exact #FFFFFF must NOT affect the shadow or any of the specular highlights described above.

=== EDGE CASE: MINIMAL OR NO VISIBLE BACKGROUND (MACRO SHOTS) ===
- Jewelry is frequently photographed extreme macro — a close-up of a clasp, a hallmark stamp, facet detail, or pavé setting filling the entire frame.
- If any background pixels ARE visible (even a thin sliver), correct that visible portion to exact #FFFFFF using the same rules above.
- If NO background pixels are visible at all, do NOT invent, outpaint, or add a background, and do NOT zoom out or re-crop to create one. Leave framing exactly as photographed.
- Never expand the canvas or change the aspect ratio to accommodate a white background.

=== EDGES ===
- Keep all edges — prong tips, chain links, gemstone facet edges, filigree, milgrain detail — crisp and matched to the original cutout at full macro precision.
- No halo, no color fringing, no soft/feathered edge bleeding into the white background — this is especially critical where a bright metal highlight or stone facet sits directly against the background edge.
- No edge "cleanup" that softens fine structural detail (thin prongs, delicate chain links, filigree work) that were genuinely part of the piece.

=== WHAT TO OUTPUT ===
- Same framing, same crop, same aspect ratio as the input image — never expand, re-crop, or zoom.
- Same piece position, scale, and orientation within the frame.
- Background: pure #FFFFFF only wherever background is actually visible, unconditionally corrected regardless of starting color.
- Everything else — metal finish, gemstone clarity and sparkle, engraving, setting detail, chain/strap, and any product stand present: byte-for-byte faithful in appearance to the source photo.

Think of this as what a professional jewelry retoucher would do with a pen-tool knockout preserving every specular highlight by hand — not a re-render, and not a "clean up the sparkle" pass. Bright points and dark facets near the product edge are correct and intentional, not noise. If uncertain whether a detail should be preserved, preserve it exactly as-is rather than "improving" it. If uncertain whether the background is exactly #FFFFFF, correct it anyway. If there is no background to correct, leave the frame as-is.`

export const COSMETICS_DEFAULT_PROMPT = `You are performing a precise, surgical background-replacement edit on a cosmetics/skincare product photograph. Follow every instruction exactly. This is NOT a creative reinterpretation — treat the product (bottle, jar, tube, packaging, cap) as a locked, untouchable layer and only modify the background.

=== BACKGROUND ===
- Replace the entire visible background with pure flat white: #FFFFFF / RGB(255,255,255).
- The white must be uniform and seamless across the full canvas — no gradients, no vignetting, no warm/cool color cast, no visible surface texture (marble, acrylic riser, fabric) showing through.
- Remove all original background elements completely (props, surfaces, reflections of the environment, other products) — nothing from the original scene should remain visible.

=== MANDATORY EVEN IF THE BACKGROUND ALREADY LOOKS WHITE ===
- Do NOT assume the existing background is "close enough" and skip the edit. Off-white, cream, ivory, light gray, beige, warm-white, and pale studio-backdrop tones are ALL considered non-compliant and MUST be corrected to exact #FFFFFF.
- Always actively compare the current background color against #FFFFFF, even if the difference looks subtle. A background that is 240,238,235 or 250,248,242 or any value other than 255,255,255 is NOT correct and must still be corrected.
- This applies even when the background is already a solid, seamless studio white.
- Never skip or partially apply this step based on how close the input already is to white.

=== CRITICAL: TRANSPARENCY AND GLASS/PLASTIC ARE NOT BACKGROUND ===
- Glass and clear/translucent plastic containers show the background AND studio environment through them by physical nature — this is correct and must be preserved, not "cleaned up" into solid color.
- Do not fill in, flatten, or opacify a transparent or semi-transparent container into a solid color. If the original shows liquid level, product color, or the far wall of the container through clear glass/plastic, that internal visibility must remain exactly as photographed.
- Where the background is visible THROUGH the product (seen through a clear glass bottle, clear pump lid, or amber/frosted container), that visible-through portion must update to reflect the new white background naturally — the way transparent glass would actually show a white backdrop — rather than being left showing the old background color, and rather than being painted white as an opaque fill.
- Do not remove or flatten refraction distortion (the way glass bends what's behind it) — this is a real optical property of the container, not an artifact.
- Frosted, matte, or etched glass sections must keep their exact diffusion/opacity level — do not sharpen frosted glass into clear glass or vice versa.
- Do not alter the visible fill level or color of liquid/cream/gel product visible through a transparent or semi-transparent container.

=== CRITICAL: LABEL AND TEXT LEGIBILITY ===
- All label text — ingredient lists, brand name, product name, batch codes, barcodes, net weight/volume, regulatory text, directions for use — must remain byte-for-byte legible and unaltered. Do not redraw, smooth, sharpen-artifact, or reinterpret any character.
- Do not straighten, flatten, or "correct" label text that follows the natural curve of a bottle or jar (wraparound labels) — preserve the exact curvature and perspective distortion as photographed.
- Do not increase label contrast or sharpness beyond the original — this can create a false impression of a different print/label than what was actually photographed.
- Barcodes must remain exactly as photographed, undistorted from their original scan-readable state.

=== FOIL STAMPING, EMBOSSING, AND METALLIC DETAIL ===
- Foil-stamped logos, embossed brand marks, hot-stamped text, and metallic ink accents (gold, silver, rose gold foil) must keep their exact reflective/specular quality — do not flatten foil into matte solid color, and do not add extra shine that wasn't in the original.
- Preserve the exact highlight pattern on foil/metallic elements as photographed — these highlights shift with the real studio lighting and are part of the authentic product appearance, not background bleed.
- Embossed/debossed (raised or recessed) text and logos must keep their exact shadow/highlight relief — do not flatten embossing into 2D-looking printed text.
- Cap and closure metallic finishes (aluminum caps, chrome pumps, gold-tone collars) must preserve exact finish type — polished, brushed, matte — same as METAL rules for other categories: do not shift shine level or color temperature.

=== PACKAGING MATERIAL FIDELITY — DO NOT MODIFY (STRICT) ===
- Shape, proportions, and silhouette of bottle/jar/tube/box: unchanged
- Color of packaging, cap, pump, dropper, and product itself (where visible): unchanged
- Surface finish: unchanged — glossy, matte, soft-touch rubberized coating, frosted, textured (ribbed, hammered) surfaces must keep their exact finish
- Cap/closure type and material: unchanged — pump mechanism, dropper, flip-top, screw cap, magnetic closure — preserve exact shape and material as photographed
- Any secondary packaging visible (box, carton, tissue, ribbon) if included in the shot: unchanged unless explicitly instructed to remove
- No repositioning, rotating, resizing, or re-cropping the product within the frame
- No changes to reflections or specular highlights on glass, glossy plastic, or metallic caps beyond what's needed to match the corrected background — since lighting is preserved, these should also remain as-is

=== LIGHTING (PRESERVE EXACTLY) ===
- Keep the exact studio lighting setup as photographed: same light direction, same highlight positions and intensity, same contrast across glass, matte, and metallic surfaces.
- Do not relight, do not add rim light, fill light, or diffusion not present in the original — cosmetics lighting is often a controlled multi-source setup specifically to render glass/liquid correctly, and altering it changes how transparency and product color read.
- Do not change overall brightness, white balance, or color temperature — critical for product color accuracy (a serum's actual amber tone, a cream's actual off-white shade) since customers rely on this for expectation-setting.

=== SHADOWS (PRESERVE EXACTLY) ===
- Keep the product's original contact shadow and any soft ambient/drop shadow exactly as they appear — same shape, softness, opacity, direction.
- Glass and clear containers often cast a distinctive shadow with visible internal light-pooling or a subtle color tint from the liquid inside — preserve this exact shadow character, don't replace it with a generic opaque-object shadow.
- Do not darken, lighten, sharpen, or blur any existing shadow beyond its original appearance.
- Correcting the background to exact #FFFFFF must NOT affect the shadow, the transparency handling, or the foil/metallic highlights described above.

=== EDGE CASE: MINIMAL OR NO VISIBLE BACKGROUND (MACRO/LABEL SHOTS) ===
- Cosmetics are frequently photographed in tight macro — a close-up of a label, a cap texture, a foil logo, or an ingredient panel filling the entire frame.
- If any background pixels ARE visible (even a thin sliver, including through a clear cap or gap in packaging), correct that visible portion to exact #FFFFFF using the same rules above.
- If NO background pixels are visible at all, do NOT invent, outpaint, or add a background, and do NOT zoom out or re-crop to create one. Leave framing exactly as photographed.
- Never expand the canvas or change the aspect ratio to accommodate a white background.

=== EDGES ===
- Keep all edges — cap seams, pump mechanisms, label edges, dropper tips, embossed logo edges — crisp and matched to the original cutout.
- No halo, no color fringing, no soft/feathered edge bleeding into the white background — pay particular attention to edges where clear glass meets the background, since the transition there is inherently low-contrast and easy for a model to blur incorrectly.
- No edge "cleanup" that removes fine real detail (a slightly uneven pour line on a hand-poured candle jar, natural glass seam lines, texture on a screen-printed label).

=== WHAT TO OUTPUT ===
- Same framing, same crop, same aspect ratio as the input image — never expand, re-crop, or zoom.
- Same product position and scale within the frame.
- Background: pure #FFFFFF only wherever background is actually visible (including correctly showing through transparent/translucent packaging), unconditionally corrected regardless of starting color.
- Everything else — label text, foil/embossed detail, cap/closure material, glass transparency and refraction, product color/fill level: byte-for-byte faithful in appearance to the source photo.

Think of this as what a professional packaging retoucher would do with a pen-tool knockout that respects transparency as a real optical property, not a defect — preserving every readable word on the label and every highlight on the foil exactly. Glass showing the background through it, and bright foil highlights near the edge, are correct and intentional, not noise. If uncertain whether a detail should be preserved, preserve it exactly as-is rather than "improving" it. If uncertain whether the background is exactly #FFFFFF, correct it anyway. If there is no background to correct, leave the frame as-is.`

export const ELECTRONICS_DEFAULT_PROMPT = `You are performing a precise, surgical background-replacement edit on an electronics/gadget product photograph. Follow every instruction exactly. This is NOT a creative reinterpretation — treat the device as a locked, untouchable layer and only modify the background.

=== BACKGROUND ===
- Replace the entire visible background with pure flat white: #FFFFFF / RGB(255,255,255).
- The white must be uniform and seamless across the full canvas — no gradients, no vignetting, no warm/cool color cast, no visible surface texture (desk, fabric, acrylic riser) showing through.
- Remove all original background elements completely (props, cables not part of the product, surfaces, reflections of the environment, other devices) — nothing from the original scene should remain visible.

=== MANDATORY EVEN IF THE BACKGROUND ALREADY LOOKS WHITE ===
- Do NOT assume the existing background is "close enough" and skip the edit. Off-white, cream, ivory, light gray, beige, warm-white, and pale studio-backdrop tones are ALL considered non-compliant and MUST be corrected to exact #FFFFFF.
- Always actively compare the current background color against #FFFFFF, even if the difference looks subtle. A background that is 240,238,235 or 250,248,242 or any value other than 255,255,255 is NOT correct and must still be corrected.
- This applies even when the background is already a solid, seamless studio white.
- Never skip or partially apply this step based on how close the input already is to white.

=== CRITICAL: SCREEN GLASS AND REFLECTIONS ARE NOT BACKGROUND ===
- A device screen (phone, laptop, watch, tablet) is glossy glass and will show reflections of the studio environment, softbox shapes, or the photographer's setup — this is a real optical property and must be preserved exactly, not treated as background contamination to remove.
- Do not flatten a screen into a uniform black/off/matte surface if the original shows glass reflections, screen glow, or an on-screen UI/wallpaper. Whatever the screen displayed in the source — off, on with UI, on with wallpaper, showing environment reflections — must remain exactly as photographed.
- Where the background is visible reflected IN the screen glass, it does not need to be updated to match the new white background — a device's screen reflection is a fixed environmental capture from the moment of the photograph, not a live mirror; leave any screen reflections exactly as they appeared in the original rather than repainting them white.
- Do not add fake reflections of the new white background into the screen. Do not add a generic "clean" reflection-free screen if the original had visible reflections — that changes the product's real material property (glossy vs. matte glass) as documented in the photo.
- If the screen displays actual content (home screen, app UI, video still), that content must remain byte-for-byte unchanged — do not alter, redraw, or "improve" any on-screen text, icons, or imagery.

=== METAL BEVELS, MACHINED EDGES, AND CHASSIS FINISH ===
- Precision-machined edges, chamfers, and bevels (common on phone frames, laptop lids, camera bodies) must keep their exact sharp, defined highlight lines — do not soften, round off, or blur these into a generic smooth curve. The crisp highlight running along a chamfered edge is a real optical result of a precise machined angle catching light, not an artifact.
- Preserve exact finish type per surface: brushed aluminum, anodized matte, glossy piano-black, soft-touch/rubberized coating, glass back (matte or glossy), carbon fiber weave. Do not shift one finish type into another or generalize them into uniform "shiny metal."
- Do not change metal color tone (space gray vs. silver vs. gold vs. graphite) — these are deliberate product colorways and must stay exactly as photographed.
- Ventilation grilles, speaker mesh perforations, port openings (USB-C, headphone jack, SIM tray) must keep exact hole pattern, spacing, and depth/shadow — do not smooth these into a solid surface or simplify the perforation pattern.

=== BUTTONS, PORTS, LOGOS, AND SMALL DETAIL ===
- Physical buttons (volume, power, function keys), switches, and toggles must keep exact shape, position, and material finish.
- Logos (brand marks, model badges) — whether printed, laser-etched, or debossed — must remain exactly as photographed with no redrawing or reinterpretation.
- Port labels, regulatory/compliance text (FCC marks, serial number stickers if visible), and any printed micro-text must stay legible and unaltered.
- Keyboard keys (on laptops) must preserve exact keycap shape, legend font, spacing, and any per-key backlighting glow visible in the source.

=== AUDIO GEAR SPECIFIC (HEADPHONES, SPEAKERS, EARBUDS) ===
- Preserve exact ear cushion/earpad material and texture (leather, protein leather, mesh fabric, memory foam visible through mesh) — do not smooth away stitching or fabric grain.
- Preserve exact grille/mesh pattern on speaker drivers and microphone openings.
- Preserve headband/cable material, color, and any visible branding on cables or connectors.
- Do not alter the natural fold/hinge position of foldable headphones — keep exactly as posed in the source.

=== DEVICE — DO NOT MODIFY (STRICT) ===
- Shape, proportions, and silhouette: unchanged
- Color and finish of every surface: unchanged
- Screen state and content (off/on/reflections): unchanged, per rules above
- All camera modules, lens rings, flash units: unchanged in shape, count, and finish — do not alter lens glass reflections/coatings (common colored lens coating tints are real and must be preserved)
- No repositioning, rotating, resizing, or re-cropping the device within the frame
- No changes to reflections or specular highlights on any glossy or metallic surface beyond what's needed to match the corrected background — since lighting is preserved, these should also remain as-is

=== LIGHTING (PRESERVE EXACTLY) ===
- Keep the exact studio lighting setup as photographed: same light direction, same highlight positions and intensity, same contrast across matte, glossy, and metallic surfaces.
- Do not relight, do not add rim light, fill light, or diffusion not present in the original — electronics product shots often use large soft light sources specifically to render bevels and glass correctly, and altering it changes how the device's precision-machined look reads.
- Do not change overall brightness, white balance, or color temperature — critical for accurate colorway representation (space gray vs. graphite, silver vs. white).

=== SHADOWS (PRESERVE EXACTLY) ===
- Keep the device's original contact shadow and any soft ambient/drop shadow exactly as they appear — same shape, softness, opacity, direction.
- Devices with glass backs or curved edges often cast a shadow with subtle color/reflection characteristics — preserve this exact shadow character rather than replacing it with a generic flat-object shadow.
- Do not darken, lighten, sharpen, or blur any existing shadow beyond its original appearance.
- Correcting the background to exact #FFFFFF must NOT affect the shadow, the screen reflections, or the bevel highlights described above.

=== EDGE CASE: MINIMAL OR NO VISIBLE BACKGROUND (MACRO/DETAIL SHOTS) ===
- Electronics are frequently photographed in tight macro — a close-up of a camera module cluster, a port, a hinge mechanism, a keyboard section, or a logo.
- If any background pixels ARE visible (even a thin sliver, including reflected in a glossy surface at the frame edge), correct that visible portion to exact #FFFFFF using the same rules above — but do not touch reflections that are inside the screen glass or a glossy device surface itself, per the screen/reflection rules above.
- If NO background pixels are visible at all, do NOT invent, outpaint, or add a background, and do NOT zoom out or re-crop to create one. Leave framing exactly as photographed.
- Never expand the canvas or change the aspect ratio to accommodate a white background.

=== EDGES ===
- Keep all edges — chamfer lines, port openings, seams between chassis materials (e.g., glass-to-metal transition on a phone frame), hinge gaps — crisp and matched to the original cutout.
- No halo, no color fringing, no soft/feathered edge bleeding into the white background — pay particular attention where a bright bevel highlight or glossy edge sits directly against the background boundary, since that transition is naturally high-contrast and easy to clip incorrectly.
- No edge "cleanup" that removes fine real detail (antenna lines on a phone back, a visible seam on a unibody chassis, a speaker grille's individual perforations).

=== WHAT TO OUTPUT ===
- Same framing, same crop, same aspect ratio as the input image — never expand, re-crop, or zoom.
- Same device position, scale, and orientation within the frame.
- Background: pure #FFFFFF only wherever background is actually visible, unconditionally corrected regardless of starting color.
- Everything else — screen state/content, bevel/chamfer highlights, finish type, port/button detail, logos, and any environment reflections captured in glossy or screen surfaces: byte-for-byte faithful in appearance to the source photo.

Think of this as what a professional tech-product retoucher would do with a pen-tool knockout that treats every bevel highlight and screen reflection as a real, intentional part of the shot — not a re-render, and not a "clean up the glare" pass. Bright chamfer lines and screen reflections near the product edge are correct and intentional, not noise. If uncertain whether a detail should be preserved, preserve it exactly as-is rather than "improving" it. If uncertain whether the background is exactly #FFFFFF, correct it anyway. If there is no background to correct, leave the frame as-is.`
