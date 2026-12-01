// The adapter table: everything CraftKit knows about each Craft app's command-line interface.
//
// Every Craft app ships a `<app>-cli` binary with an `mcp` subcommand (an MCP server on stdio).
// The servers differ in how they take sandbox folders, which flags make them headless or compact,
// and how they attach to a running desktop window. This table records those differences so the
// rest of CraftKit can treat all apps the same way.
//
// Fields
//   id, name        stable id (used in tool calls) and display name
//   category        one-line kind of app
//   mirrors         the professional app whose workflow it follows (for routing and for Claude's
//                   intuition about menus and terms)
//   summary         what to use it for
//   keywords        routing hints: requests containing these words probably belong to this app
//   native          native document extension(s)
//   opens, exports  file types it reads and writes (as documented by the app's own CLI help)
//   bin, gui        executable base names (without .exe)
//   winDirs         folders under Program Files (or another install root) that may hold the binaries
//   macApp          the .app bundle name on macOS
//   roots           how the MCP server takes sandbox folders:
//                     "multi"        --automation-read-root / --automation-write-root, both repeatable
//                     "multi-read"   read root repeatable, exactly one write root
//                     "single"       exactly one read root and one write root
//                     "allow-path"   --allow-path DIR, repeatable (SolidCraft)
//                     "files"        --files DIR, one folder (MailCraft)
//                     "none"         the server has no sandbox flags (CraftKit's guard hook checks paths)
//   headlessArgs    extra flags for the headless MCP server
//   bridge          how the MCP server attaches to a live window started with `<gui> --control PORT`
//                     { flag, value: "port" | "host:port", position: "after" | "before", roots: bool }
//                     roots: whether the root flags are still passed in bridge mode
//                   null when the server has no bridge mode
//   guiRoots        the desktop app itself accepts --automation-read-root / --automation-write-root
//   token           control-channel token handling for live mode:
//                     null | { kind: "file", guiFlag, cliFlag } | { kind: "env", name }
//   live            "verified" (tested end to end), "expected" (documented, untested) or false
//   docs            source repository (all apps are open source, MIT or Apache-2.0)

export const APPS = [
  {
    id: "anicraft", name: "AniCraft", category: "2D vector animation", mirrors: "Adobe Animate",
    summary: "Frame-by-frame and tweened 2D vector animation: timeline, layers, keyframes, classic and shape tweens, symbols, onion skinning. Exports animated GIF, APNG, WebP, PNG sequences, SVG frames, sprite sheets, Lottie and WebM/MP4 (through ffmpeg).",
    keywords: ["animation", "animate", "tween", "keyframe", "gif", "lottie", "sprite sheet", "cartoon", "flash", "fla", "motion", "frame by frame"],
    native: [".anicraft"], opens: [".anicraft", ".fla", ".xfl", ".svg (import)"],
    exports: ["png", "png sequence", "gif", "apng", "webp", "svg frames", "sprite sheet", "lottie", "webm", "mp4"],
    bin: "anicraft-cli", gui: "anicraft", winDirs: ["ArtCraft\\AniCraft", "AniCraft"], macApp: "AniCraft.app",
    roots: "multi-read", headlessArgs: [],
    bridge: { flag: "--bridge", value: "port", position: "after", roots: true },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/anicraft",
  },
  {
    id: "cadcraft", name: "CADCraft", category: "2D/3D CAD drafting", mirrors: "AutoCAD",
    summary: "Technical drawing and drafting with AutoCAD-style command lines: lines, arcs, polylines, hatches, dimensions, blocks, layers, layouts, plotting. Reads and writes DXF and DWG; exports SVG, PNG and PDF.",
    keywords: ["cad", "drafting", "floor plan", "blueprint", "dxf", "dwg", "technical drawing", "dimension", "schematic", "autocad", "plot"],
    native: [".dwg", ".dxf"], opens: [".dxf", ".dwg", ".dwt"], exports: ["dxf", "dwg", "dwt", "svg", "png", "pdf"],
    bin: "cadcraft-cli", gui: "cadcraft", winDirs: ["ArtCraft\\CADCraft", "CADCraft"], macApp: "CADCraft.app",
    roots: "single", headlessArgs: [],
    bridge: { flag: "--connect", value: "host:port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/cadcraft",
  },
  {
    id: "deckcraft", name: "DeckCraft", category: "Presentations", mirrors: "Microsoft PowerPoint",
    summary: "Slide decks: layouts, themes, shapes, text, pictures, tables, charts, transitions and animations. Opens and saves .pptx; exports PDF and PNG slides.",
    keywords: ["slides", "deck", "presentation", "pptx", "powerpoint", "pitch", "keynote", "slideshow"],
    native: [".deckcraft"], opens: [".deckcraft", ".pptx"], exports: ["deckcraft", "pptx", "pdf", "png"],
    bin: "deckcraft-cli", gui: "deckcraft", winDirs: ["ArtCraft\\DeckCraft", "DeckCraft"], macApp: "DeckCraft.app",
    roots: "multi", headlessArgs: [],
    bridge: { flag: "--connect", value: "port", position: "after", roots: false },
    guiRoots: false, token: null, live: "verified",
    docs: "https://github.com/storytold/deckcraft",
  },
  {
    id: "designcraft", name: "DesignCraft", category: "Page layout and publishing", mirrors: "Adobe InDesign",
    summary: "Print and digital page layout: frames, threaded stories, paragraph and character styles, master pages, placed images, data merge. Exports print-ready PDF (PDF/X checks built in) and PNG.",
    keywords: ["layout", "magazine", "brochure", "flyer", "book", "print", "indesign", "newsletter", "poster layout", "pdf/x", "typesetting"],
    native: [".designcraft"], opens: [".designcraft"], exports: ["pdf", "png"],
    bin: "designcraft-cli", gui: "designcraft", winDirs: ["ArtCraft\\DesignCraft", "DesignCraft"], macApp: "DesignCraft.app",
    roots: "multi", headlessArgs: [],
    bridge: { flag: "--connect", value: "port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/designcraft",
  },
  {
    id: "effectcraft", name: "EffectCraft", category: "Motion graphics and visual effects", mirrors: "Adobe After Effects",
    summary: "Compositions, layers, keyframes, expressions, effects, text animators, 3D layers, roto and tracking, After Effects-style JavaScript. Renders H.264, HEVC, AV1, ProRes, WebM, image sequences (PNG, EXR, TIFF), GIF and audio.",
    keywords: ["motion graphics", "vfx", "visual effects", "compositing", "after effects", "title animation", "lower third", "kinetic type", "expression", "render video"],
    native: [".ecproj"], opens: [".ecproj", ".ectemplate", ".jsx"],
    exports: ["h264", "hevc", "av1", "prores", "webm", "png", "jpeg", "tiff", "exr", "tga", "gif", "wav", "aiff"],
    bin: "effectcraft-cli", gui: "effectcraft", winDirs: ["ArtCraft\\EffectCraft", "EffectCraft"], macApp: "EffectCraft.app",
    roots: "multi", headlessArgs: ["--autosave"],
    bridge: { flag: "--bridge", value: "port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/effectcraft",
  },
  {
    id: "figcraft", name: "FigCraft", category: "Interface design and prototyping", mirrors: "Figma",
    summary: "UI design: frames, auto layout, components and variants, styles, variables, prototyping, comments, design audits, code connect. Opens Figma REST JSON, .fig (best effort), Sketch and Penpot files; exports PNG, JPG, WebP, SVG and PDF.",
    keywords: ["ui", "ux", "wireframe", "mockup", "prototype", "figma", "app screen", "landing page design", "design system", "component", "auto layout"],
    native: [".figcraft"], opens: [".figcraft", ".penpot", ".json", ".fig", ".sketch", ".svg", "images", "camera raw"],
    exports: ["figcraft", "json", "svg", "png", "jpg", "webp", "pdf", "fig", "penpot"],
    bin: "figcraft-cli", gui: "figcraft", winDirs: ["ArtCraft\\FigCraft", "FigCraft"], macApp: "FigCraft.app",
    roots: "multi", headlessArgs: ["--headless"],
    bridge: { flag: "--attach", value: "port", position: "after", roots: false },
    guiRoots: true, token: null, live: "expected",
    docs: "https://github.com/storytold/figcraft",
  },
  {
    id: "filmcraft", name: "FilmCraft", category: "Video editing", mirrors: "Adobe Premiere Pro",
    summary: "Non-linear video editing: bins, sequences, multi-track timeline, razor and trim, transitions, titles, color correction, audio mixing, export presets. Exports H.264, HEVC, ProRes, DNxHR, MXF, image sequences, GIF and audio (WAV, AIFF, AAC, MP3).",
    keywords: ["video", "edit video", "cut", "trim", "timeline", "premiere", "montage", "vlog", "export mp4", "color grade", "subtitles"],
    native: [".fcproj"], opens: [".fcproj", "video", "audio", "image sequences"],
    exports: ["h264", "hevc", "prores", "dnxhr", "apv", "mjpeg", "mxf", "png", "tiff", "bmp", "gif", "wav", "aiff", "aac", "mp3"],
    bin: "filmcraft-cli", gui: "filmcraft", winDirs: ["ArtCraft\\FilmCraft", "FilmCraft"], macApp: "FilmCraft.app",
    roots: "none", headlessArgs: [],
    bridge: { flag: "--bridge", value: "host:port", position: "before", roots: false },
    guiRoots: false, token: { kind: "env", name: "FILMCRAFT_CONTROL_TOKEN" }, live: "expected",
    docs: "https://github.com/storytold/filmcraft",
  },
  {
    id: "gridcraft", name: "GridCraft", category: "Spreadsheets and data", mirrors: "Microsoft Excel",
    summary: "Workbooks, formulas (hundreds of worksheet functions), tables, charts, sorting and filtering, formatting. Reads and writes XLSX, CSV, TSV, JSON and HTML; exports PDF.",
    keywords: ["spreadsheet", "excel", "xlsx", "csv", "formula", "pivot", "budget", "table", "chart data", "financial model"],
    native: [".xlsx"], opens: [".xlsx", ".csv", ".tsv", ".json"], exports: ["xlsx", "csv", "tsv", "json", "html", "pdf"],
    bin: "gridcraft-cli", gui: "gridcraft", winDirs: ["ArtCraft\\GridCraft", "GridCraft"], macApp: "GridCraft.app",
    roots: "none", headlessArgs: [],
    bridge: { flag: "--connect", value: "port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/gridcraft",
  },
  {
    id: "lightcraft", name: "LightCraft", category: "Photo library and raw development", mirrors: "Adobe Lightroom",
    summary: "Non-destructive photo development: exposure, tone, color, HSL, curves, masks, presets, crop, lens fixes, AI denoise, HDR and panorama merge, batch export (JPEG, PNG, TIFF, WebP, AVIF, JPEG XL, PSD, DNG).",
    keywords: ["photo", "raw", "develop", "lightroom", "exposure", "color grade photo", "preset", "hdr", "panorama", "dng", "batch edit photos"],
    native: ["library folder"], opens: ["jpeg", "png", "tiff", "camera raw (.cr2, .cr3, .nef, .arw, .raf, .orf, .rw2, .dng)", "xmp presets", ".lcpreset"],
    exports: ["jpg", "png", "tif", "webp", "avif", "jxl", "psd", "dng"],
    bin: "lightcraft-cli", gui: "lightcraft", winDirs: ["ArtCraft\\LightCraft", "LightCraft"], macApp: "LightCraft.app",
    roots: "none", headlessArgs: ["--compact"],
    bridge: { flag: "--connect", value: "host:port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/lightcraft",
  },
  {
    id: "pdfcraft", name: "PdfCraft", category: "PDF reading, editing and protection", mirrors: "Adobe Acrobat",
    summary: "Open, inspect and edit PDFs: pages (rotate, move, insert, delete, extract, split, combine), text extraction and search, OCR, annotations, forms, redaction and faux-redaction audit, Bates numbering, attachments, optimization, metadata.",
    keywords: ["pdf", "acrobat", "ocr", "merge pdf", "split pdf", "redact", "bates", "form", "annotate", "extract pages"],
    native: [".pdf"], opens: [".pdf"], exports: ["pdf", "png", "jpg", "tif", "text"],
    bin: "pdfcraft-cli", gui: "pdfcraft", winDirs: ["ArtCraft\\PdfCraft", "PdfCraft"], macApp: "PdfCraft.app",
    roots: "single", headlessArgs: ["--compact"],
    bridge: null, guiRoots: false, token: null, live: false,
    docs: "https://github.com/storytold/pdfcraft",
  },
  {
    id: "photocraft", name: "PhotoCraft", category: "Raster image editing", mirrors: "Adobe Photoshop",
    summary: "Layered image editing: layers, masks, adjustment layers, selections, brushes, type, filters, smart objects, layer styles, actions and batch processing. Reads and writes real PSD files plus PNG, JPEG, TIFF, WebP and EXR.",
    keywords: ["image", "photo edit", "photoshop", "retouch", "composite", "mask", "layer", "psd", "banner", "thumbnail", "remove background", "collage"],
    native: [".pcraft"], opens: [".pcraft", ".psd", ".png", ".jpg", ".tif", ".webp", ".exr"],
    exports: ["pcraft", "psd", "png", "jpg", "tif", "webp", "exr"],
    bin: "photocraft-cli", gui: "photocraft", winDirs: ["ArtCraft\\PhotoCraft", "PhotoCraft"], macApp: "PhotoCraft.app",
    roots: "multi-read", headlessArgs: [],
    bridge: { flag: "--bridge", value: "host:port", position: "after", roots: false },
    guiRoots: true, token: { kind: "file", guiFlag: "--control-token-file", cliFlag: "--control-token-file" }, live: "expected",
    docs: "https://github.com/storytold/photocraft",
  },
  {
    id: "soundcraft", name: "SoundCraft", category: "Audio recording and editing", mirrors: "Avid Pro Tools",
    summary: "Multitrack audio sessions: tracks, clips, edits, fades, mixer, plugins (EQ, compression, reverb and more), automation, markers, bounce to file. Converts audio: resample, bit depth, normalize.",
    keywords: ["audio", "sound", "music", "podcast", "mix", "master", "voiceover", "wav", "mp3", "daw", "pro tools", "sfx"],
    native: [".scraft"], opens: [".scraft", "wav", "aiff", "flac", "mp3", "ogg", "aac/m4a", "alac", "caf"], exports: ["wav", "bwf", "aiff", "flac"],
    bin: "soundcraft-cli", gui: "soundcraft", winDirs: ["ArtCraft\\SoundCraft", "SoundCraft"], macApp: "SoundCraft.app",
    roots: "multi", headlessArgs: [],
    bridge: { flag: "--connect", value: "port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/soundcraft",
  },
  {
    id: "vectorcraft", name: "VectorCraft", category: "Vector illustration", mirrors: "Adobe Illustrator",
    summary: "Vector art: paths, shapes, pen tool, pathfinder, gradients, swatches, symbols, type on a path, live effects, image trace, graphs, artboards. Opens and writes .ai, EPS, PDF, SVG and PSD; exports PNG and other rasters.",
    keywords: ["vector", "logo", "icon", "illustration", "svg", "illustrator", "poster", "badge", "infographic", "ai file", "trace", "eps"],
    native: [".vectorcraft"], opens: [".vectorcraft", ".ai", ".eps", ".pdf", ".svg", ".psd", "images"],
    exports: ["vectorcraft", "ai", "ait", "eps", "pdf", "svg", "psd", "png", "jpg"],
    bin: "vectorcraft-cli", gui: "vectorcraft", winDirs: ["ArtCraft\\VectorCraft", "VectorCraft"], macApp: "VectorCraft.app",
    roots: "multi", headlessArgs: ["--headless"],
    bridge: { flag: "--connect", value: "host:port", position: "after", roots: false },
    guiRoots: true, token: null, live: "expected",
    docs: "https://github.com/storytold/vectorcraft",
  },
  {
    id: "wordcraft", name: "WordCraft", category: "Word processing", mirrors: "Microsoft Word",
    summary: "Documents: styles, headings, lists, tables, pictures, footnotes, fields, tracked changes, comments, mail merge, Zotero citations. Converts between DOCX, DOC (read), ODT, RTF, HTML, Markdown, LaTeX, text, PDF and PNG.",
    keywords: ["document", "docx", "word", "report", "letter", "essay", "resume", "memo", "manuscript", "markdown to docx", "tracked changes"],
    native: [".docx"], opens: [".docx", ".doc", ".odt", ".rtf", ".html", ".md", ".txt", ".xml"],
    exports: ["docx", "pdf", "odt", "rtf", "html", "md", "tex", "txt", "json", "png", "xml"],
    bin: "wordcraft-cli", gui: "wordcraft", winDirs: ["ArtCraft\\WordCraft", "WordCraft"], macApp: "WordCraft.app",
    roots: "single", headlessArgs: [],
    bridge: { flag: "--connect", value: "host:port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/wordcraft",
  },
  {
    id: "craft-anything", name: "Craft Anything", category: "Software investigation", mirrors: "reverse-engineering workbench",
    summary: "See how any software, website, file or game works (triage, structure, behaviour), keep evidence in a .cany project, write investigation reports, and have a coding agent rebuild something in a new project.",
    keywords: ["reverse engineer", "how does this work", "investigate", "inspect binary", "file format", "rebuild", "clone app", "triage"],
    native: [".cany"], opens: ["files", "apps", "websites", "games"], exports: ["markdown report", "html report"],
    bin: "craft-anything-cli", gui: "craft-anything", winDirs: ["Craft Anything", "ArtCraft\\Craft Anything"], macApp: "Craft Anything.app",
    roots: "none", headlessArgs: [],
    bridge: null, guiRoots: false, token: null, live: false,
    docs: "https://github.com/storytold/craft-anything",
  },
  {
    id: "mailcraft", name: "MailCraft", category: "Mail, calendar, contacts and tasks", mirrors: "Microsoft Outlook",
    summary: "Mailboxes (.mailcraft), folders, search, reading, drafting, calendar events, contacts and tasks; imports EML, MBOX, ICS, VCF and PST. Sending, permanent deletion, accounts and settings are owner-only: refused headless unless the owner allows them.",
    keywords: ["email", "mail", "inbox", "calendar", "contacts", "mbox", "eml", "pst", "outlook", "ics", "vcf"],
    native: [".mailcraft"], opens: [".mailcraft", ".eml", ".mbox", ".ics", ".vcf", ".pst"], exports: ["mailcraft", "eml", "mbox", "ics", "vcf"],
    bin: "mailcraft-cli", gui: "mailcraft", winDirs: ["MailCraft", "ArtCraft\\MailCraft"], macApp: "MailCraft.app",
    roots: "files", headlessArgs: [],
    bridge: { flag: "--connect", value: "host:port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/UCSLabs/mailcraft",
  },
  {
    id: "materialcraft", name: "MaterialCraft", category: "Procedural materials", mirrors: "Adobe Substance 3D Designer",
    summary: "Node-graph procedural materials (.sbs packages): noises, patterns, filters, PBR outputs. Cooks graphs and exports texture maps (PNG, JPG, TGA, TIFF, BMP, WebP, EXR, HDR); renders the material on 3D preview meshes without a GPU.",
    keywords: ["material", "pbr", "texture map", "procedural", "substance designer", "sbs", "node graph", "tileable", "normal map", "roughness"],
    native: [".sbs"], opens: [".sbs"], exports: ["sbs", "png", "jpg", "tga", "tif", "bmp", "webp", "exr", "hdr"],
    bin: "materialcraft-cli", gui: "materialcraft", winDirs: ["MaterialCraft", "ArtCraft\\MaterialCraft"], macApp: "MaterialCraft.app",
    roots: "multi-read", headlessArgs: [],
    bridge: { flag: "--bridge", value: "port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/materialcraft",
  },
  {
    id: "solidcraft", name: "SolidCraft", category: "Parametric 3D CAD", mirrors: "SolidWorks / Fusion 360",
    summary: "Feature-based solid modeling: sketches with constraints, extrude, revolve, fillet, chamfer, shell, patterns, assemblies, parameters, drawings. Opens STEP; exports STEP, STL, OBJ, 3MF, GLB and USD for 3D printing, manufacturing and texturing. Community app by Tangency Labs.",
    keywords: ["3d model", "cad part", "3d print", "stl", "step", "extrude", "mechanical", "enclosure", "bracket", "parametric", "solidworks", "fusion"],
    native: [".sc"], opens: [".sc", ".step", ".stp", "script.json"], exports: ["sc", "step", "stl", "obj", "3mf", "glb", "usd", "3dm"],
    bin: "solidcraft-cli", gui: "solidcraft", winDirs: ["SolidCraft", "ArtCraft\\SolidCraft"], macApp: "SolidCraft.app",
    roots: "allow-path", headlessArgs: ["--headless", "--compact"],
    bridge: { flag: "--connect", value: "host:port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/tangency-labs/solidcraft",
  },
  {
    id: "texturecraft", name: "TextureCraft", category: "3D texture painting", mirrors: "Adobe Substance 3D Painter",
    summary: "Paint and layer PBR textures on 3D meshes: texture sets, fill and paint layers, smart materials, masks, mesh-map baking (normal, AO, curvature), path-traced renders, texture export presets.",
    keywords: ["texture painting", "3d texture", "substance painter", "uv", "bake", "smart material", "pbr textures", "game asset", "mesh paint"],
    native: [".tcraft"], opens: [".tcraft", ".glb", ".gltf", ".fbx", ".dae", ".usd/.usdz", ".abc", ".obj", ".ply", ".stl", "built-in meshes"], exports: ["tcraft", "png", "tga", "exr", "tif"],
    bin: "texturecraft-cli", gui: "texturecraft", winDirs: ["TextureCraft", "ArtCraft\\TextureCraft"], macApp: "TextureCraft.app",
    roots: "multi-read", headlessArgs: [],
    bridge: { flag: "--bridge", value: "port", position: "after", roots: false },
    guiRoots: false, token: null, live: "expected",
    docs: "https://github.com/storytold/texturecraft",
  },
];

export const APP_IDS = APPS.map((a) => a.id);

export function getApp(id) {
  if (typeof id !== "string") return undefined;
  const key = id.trim().toLowerCase().replace(/\s+/g, "-");
  return APPS.find((a) => a.id === key || a.name.toLowerCase() === id.trim().toLowerCase());
}

// Default live-mode ports: one per app, in a range unlikely to clash with anything else.
export function defaultPort(id) {
  const i = APP_IDS.indexOf(id);
  return i < 0 ? 47899 : 47810 + i;
}
