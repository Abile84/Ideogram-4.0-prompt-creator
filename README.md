# Ideogram-4.0-prompt-creator
A lightweight, zero-dependency browser tool for visually composing structured JSON prompts for Ideogram 4

![Ideogram 4 prompt builder GUI](screenshot1.png)





---

## Why this tool?

Ideogram 4 is trained on structured JSON captions rather than plain text. While plain text works, the structured format significantly improves spatial layout, style fidelity, and element placement. Writing this JSON by hand is tedious and error-prone — this tool gives you a visual, point-and-click interface to build it correctly.

---

## Features

- **Visual canvas** — draw bounding boxes by dragging; click an existing box to select and edit it
- **Automatic coordinate conversion** — pixel positions on the canvas are automatically converted to the 0–1000 normalized scale required by Ideogram 4 (`[y_min, x_min, y_max, x_max]`)
- **Aspect ratio presets** — quickly switch between common output sizes (1:1, 16:9, 9:16, 3:2, 2:3) or enter a custom resolution
- **Full style controls** — medium, aesthetics, lighting, photo settings, art style
- **Color palette pickers** — visual color pickers for both the global palette and per-element palettes (up to 16 global, 5 per element)
- **Element editor** — set each bounding box as `obj` or `text`, add a description, and optionally specify the literal text to render
- **Live JSON output** — the JSON updates in real time as you edit any field
- **One-click copy** — copy the final JSON to clipboard instantly
- **No build step, no dependencies** — pure HTML, CSS, and JavaScript; open `index.html` in any modern browser

---

![Ideogram 4 prompt builder GUI](screenshot2.png)

## Getting started

### Option 1 — Open directly

```bash
git clone https://github.com/your-username/ideogram-builder.git
cd ideogram-builder
open index.html          # macOS
xdg-open index.html      # Linux
start index.html         # Windows
```

No server required. The only external resource is the [Inter](https://fonts.google.com/specimen/Inter) font loaded from Google Fonts — an internet connection is needed on the first load (it will be cached afterward). Everything else runs entirely offline.

### Option 2 — Download ZIP

Download the repository as a ZIP, extract it, and double-click `index.html`.

---

## File structure

```
ideogram-builder/
├── index.html      # Application markup and layout
├── style.css       # All styles (uses CSS custom properties for theming)
├── script.js       # All application logic (canvas, bbox management, JSON generation)
└── README.md
```

---

## How to use

### 1. Set canvas dimensions

Choose a preset from the dropdown (e.g. `1024 × 1024`, `1344 × 768`) or select **Custom** to enter your own width and height. These dimensions represent the final image size you intend to generate.

### 2. Draw bounding boxes

Click and drag on the canvas to draw a bounding box around a region. Each box gets a distinct color and an index number.

- **Draw** — click and drag on an empty area of the canvas
- **Select** — click on an existing box to select it
- **Delete** — click the `×` button next to a box in the list, or use the delete button in the editor panel
- **Reset all** — click the **Reset bbox** button to clear all boxes at once

### 3. Configure each bounding box

When a box is selected, the editor panel appears below the list:

| Field | Description |
|---|---|
| **tipo** | `obj` for objects/subjects, `text` for regions where Ideogram should render readable text |
| **testo** | The literal string to render (only shown when type is `text`) |
| **descrizione** | A detailed description of what should appear in this region |
| **color_palette** | Up to 5 colors for this specific element |

### 4. Fill in the style fields

All fields are optional. Include only what is relevant to your prompt.

| Field | Description |
|---|---|
| **high_level_description** | One or two sentences describing the overall image |
| **medium** | The output medium — `photograph`, `illustration`, `3d_render`, `painting`, `graphic_design`, or custom |
| **aesthetics** | Visual style keywords (e.g. `moody, cinematic, desaturated`) |
| **lighting** | Lighting description (e.g. `golden hour, rim light, dramatic shadows`) |
| **photo** | Camera and lens details — only relevant when medium is `photograph` |
| **art_style** | Style description for non-photographic media (e.g. `flat vector illustration`) |
| **color_palette** | Global palette of up to 16 colors applied to the whole image |
| **background** | Description of the scene background / environment |

### 5. Copy the JSON

The **JSON output** box at the bottom of the right panel updates live. When you're happy with the prompt, click **Copy JSON** to copy it to your clipboard.

---

## JSON output format

The tool generates a JSON object following the Ideogram 4 structured caption schema:

```json
{
  "high_level_description": "A barista pouring latte art in a cozy coffee shop.",
  "style_description": {
    "aesthetics": "warm, cozy, soft bokeh",
    "lighting": "warm indoor light, backlit steam",
    "photo": "35mm, f/1.8",
    "medium": "photograph",
    "color_palette": ["#C8A97E", "#3B2A1A", "#F5ECD7"]
  },
  "compositional_deconstruction": {
    "background": "A blurred coffee shop interior with wooden shelves and warm pendant lights.",
    "elements": [
      {
        "type": "obj",
        "bbox": [120, 200, 880, 800],
        "desc": "A barista's hands carefully pouring steamed milk into a ceramic cup, forming a leaf pattern.",
        "color_palette": ["#F5ECD7", "#C8A97E"]
      },
      {
        "type": "text",
        "bbox": [20, 600, 200, 980],
        "text": "DAILY BREW",
        "desc": "A small handwritten-style label on a chalkboard in the background."
      }
    ]
  }
}
```

**Coordinate system:** bounding box coordinates are in `[y_min, x_min, y_max, x_max]` order, normalized to a 0–1000 scale relative to the canvas dimensions. The tool handles the conversion from pixel positions automatically.

**Key order matters** in Ideogram 4 — the tool always outputs keys in the correct order as required by the model.

---

## Browser compatibility

| Browser | Support |
|---|---|
| Chrome / Edge 90+ | ✅ Full support |
| Firefox 90+ | ✅ Full support |
| Safari 15+ | ✅ Full support |

Requires support for the Canvas API, CSS Custom Properties, and `navigator.clipboard`. All modern browsers qualify.

---

## Offline use

To use the tool fully offline, replace the Google Fonts import at the top of `style.css`:

```css
/* Remove this line: */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap');

/* And replace the font stack in the :root block with: */
--font: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

---

## Roadmap / ideas

- [ ] Drag to reposition and resize existing bounding boxes
- [ ] Export / import the current session as JSON for later editing
- [ ] Dark mode
- [ ] Undo / redo
- [ ] Background image upload as canvas reference
- [ ] Magic Prompt integration (call the Ideogram Magic Prompt API or a local LLM to expand a short description into a full structured caption)

---


## References

- [Ideogram 4 prompting guide](https://github.com/ideogram-oss/ideogram4/blob/main/docs/prompting.md) — the official structured caption schema this tool is based on


---

## License

GNU— see [LICENSE](LICENSE) for details.
