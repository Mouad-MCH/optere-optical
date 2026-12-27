# OPTÈRE: AI image and video prompts

## How to use

1. Start **every** prompt with the style block below, then add the prompt for that image.
2. Generate at the highest quality the tool offers. Save the raw file as `media/raw/<file name>`.
3. Run `npm run media` and it makes the web versions (WebP/AVIF, AV1 + MP4, posters).
4. Real brand logos must never appear. If one shows up in a result, regenerate it.

### Style block (paste first, every time)

> Editorial eyewear campaign photo, soft natural window light from the left, warm cream background (#ECE7DF), muted sage-green accents, shallow depth of field, 85mm lens, calm confident expression, natural skin texture, no text, no logos, no watermark.

The **hero images** and **The Lab** don't need AI: they come from our own 3D model.

---

## A. Frames grid: 6 portraits (vertical 4:5, ~1600×2000)

| File | Prompt (after the style block) |
|---|---|
| `grid-atlas.jpg` | Close-up portrait of a Moroccan man in his 40s with a short groomed beard wearing thin round silver metal glasses, white linen shirt, slight smile, looking at camera. |
| `grid-midnight.jpg` | Close-up portrait of a Moroccan woman in her 30s wearing angular silver metal sunglasses with blue-tinted lenses and small side shields, hair tied back, beige knit sweater, looking slightly off-camera. |
| `grid-agdal.jpg` | Close-up portrait of a young man in his 20s with dark curly hair wearing browline glasses (tortoiseshell acetate brows on a thin gold metal rim), cream turtleneck, relaxed expression. |
| `grid-aviator.jpg` | Close-up portrait of a woman in her 60s with short silver hair wearing thin gold aviator optical glasses with clear lenses, camel wool coat, warm smile. |
| `grid-square.jpg` | Close-up portrait of a young woman in her 20s wearing a soft beige hijab and square black acetate glasses, cream blouse, confident look at camera. |
| `grid-clear.jpg` | Close-up portrait of a man in his late 20s with a light stubble wearing transparent crystal round acetate glasses, plain white t-shirt, looking off to the side. |

## B. Try-on teaser (vertical 3:4, ~1500×2000)

The 3D glasses drop onto this face on the page, so the person must **not** wear glasses and must look straight into the camera. After generating, update `tryon.face` in `src/content/site.ts` (eye midpoint, width, tilt).

| File | Prompt |
|---|---|
| `tryon-face.jpg` | Head-and-shoulders portrait of a young Moroccan woman looking straight into the camera as if into her phone's front camera, head level and facing forward, both eyes fully visible, no glasses, soft smile, hair falling past her shoulders, plain light grey-beige wall behind. |

## C. 4 steps (square 1:1, ~1200×1200, shown in circles)

| File | Prompt |
|---|---|
| `step-1-eyetest.jpg` | A calm eye test in a bright optician's room: a woman looks into a phoropter while an optician adjusts it, seen from the side, soft daylight, no text on the walls. |
| `step-2-frame.jpg` | Three pairs of glasses (round silver metal, angular metal sunglasses with blue lenses, tortoiseshell browline) laid on a linen cloth next to a small tray of loose lens samples, top-down still life. |
| `step-3-lab.jpg` | Close-up of an optician's hands in a clean optical lab placing a lens into a frame with fine tools, soft focus lab equipment behind, no faces. |
| `step-4-ships.jpg` | A cream cardboard box opened to show a sage-green glasses case and a cleaning cloth inside, on a light wooden table, soft shadow. |

## D. Reviews: 4 portraits (square 1:1, ~1200×1200)

| File | Prompt |
|---|---|
| `review-1.jpg` | Portrait of a Moroccan man in his 60s with white hair and thin gold glasses, grey cardigan, kind smile. |
| `review-2.jpg` | Portrait of a female university student in her early 20s with long dark hair and round black glasses, denim jacket, laughing. |
| `review-3.jpg` | Portrait of a man in his 30s in a navy blazer wearing rectangular black glasses, office background softly blurred, confident. |
| `review-4.jpg` | Portrait of a woman in her 50s wearing a patterned headscarf and tortoiseshell glasses, warm smile, soft daylight. |

## E. Video reels: 5 clips (vertical 9:16, 1080×1920, 6–8 s, no sound needed)

Add this to the style block for videos: *Smooth slow camera movement, natural motion, realistic, no cuts.*

| File | Prompt |
|---|---|
| `reel-1.mp4` | A young woman at a sunny café terrace in Rabat puts on round tortoiseshell glasses, looks up and smiles at the camera. Slow push-in. |
| `reel-2.mp4` | A man at a wooden desk with a laptop adjusts his tortoiseshell browline glasses and leans back, relaxed. Slow orbit to the side. |
| `reel-3.mp4` | Three friends in a bright optical shop try on glasses in front of a mirror and laugh together. Handheld, gentle movement. |
| `reel-4.mp4` | Close-up of a woman by the sea at golden hour wearing angular gold metal sunglasses with amber lenses, turning her head slowly toward the camera, wind in her hair. |
| `reel-5.mp4` | An optician gently fits a pair of thin metal glasses onto a smiling older man's face in a calm minimalist shop. Slow push-in. |

## F. Book section opening photo (horizontal 16:9, ~2400×1350)

Shown at the top of the Book / visit section (it used to be a separate call-to-action band).

| File | Prompt |
|---|---|
| `cta-group.jpg` | Group portrait of five people of different ages (20s to 60s), Mediterranean and North African features, all wearing different glasses, earthy beige and brown clothing, standing close together, warm studio light, sage-green backdrop. |

## G. Visit us (horizontal 3:2, ~2400×1600)

| File | Prompt |
|---|---|
| `shop-interior.jpg` | Interior of a small minimalist optical shop, light oak wall shelves with glasses neatly displayed, a round mirror, a cream counter, large window with soft daylight, plants, calm and premium, no people, no signage. |

## H. Footer stand: not needed

The footer stand is drawn in CSS and holds our own 3D cut-outs, so it needs no AI image.

---

**Total: 22** (17 images + 5 video reels).
