# Project Context

## Project Overview
Japanese Learning Assistant Web App — a full-stack app with React frontend + Atoms Cloud backend.
Features: vocabulary search, grammar memory, photo OCR recognition, PDF book reading, daily sentences, media recommendations, JLPT level filtering.

## Key Decisions
| Date | Decision | By | Rationale |
|------|----------|-----|-----------|
| 2026-05-15 | Use deepseek-v3.2 for text AI | Alex | User requested deepseek for text model |
| 2026-05-15 | Use gemini-2.5-pro for image/multimodal | Alex | Best multimodal for photo OCR |
| 2026-05-15 | Sakura/Japanese aesthetic theme | Alex | Matches reference image provided by user |

## Constraints
Active theme: Japanese Sakura Theme
- Primary color: #8B5A6B (deep sakura pink)
- Secondary color: #C8A4B4 (light pink)
- Background: #FDF6F0 (warm cream/ivory)
- Accent: #4A7C8E (muted teal/blue)
- Text: #3D2B35 (dark plum)
- Card background: #FFFFFF with soft shadows
- Font: Noto Sans JP for Japanese text, system sans-serif for UI
- Border radius: rounded-xl for cards
- Visual elements: sakura petals, Japanese patterns, soft gradients
- Layout: Left sidebar navigation + main content area + right panel widgets