# Architecture Design

## System Overview
Full-stack Japanese Learning Assistant. React SPA frontend communicates with Atoms Cloud backend via web-sdk. AI features use client.ai (gentxt streaming, genimg) and client.apiCall.invoke for PDF analysis.

## Tech Stack
| Layer | Technology |
|-------|-----------|
| Frontend | React + TypeScript + Vite + shadcn/ui + Tailwind CSS |
| Backend | Atoms Cloud (FastAPI auto-generated) |
| AI Text | deepseek-v3.2 via client.ai.gentxt |
| AI Image/OCR | gemini-2.5-pro via client.ai.gentxt (multimodal) |
| AI PDF | analyzepdf via client.apiCall.invoke |
| Auth | Atoms Cloud client.auth |
| Database | Atoms Cloud PostgreSQL via client.entities |

## Module Design
| Module | Responsibility | Key Files |
|--------|---------------|-----------|
| Layout | Sidebar nav, header, global JLPT level selector | src/components/Layout.tsx |
| Dashboard | Home page, daily sentence, goals, calendar | src/pages/Index.tsx |
| Vocabulary | Word search with AI, JLPT filter, favorites | src/pages/Vocabulary.tsx |
| Grammar | Grammar points, JLPT filter, memory cards | src/pages/Grammar.tsx |
| PhotoOCR | Image upload, OCR recognition, word extraction | src/pages/PhotoRecognition.tsx |
| BookReader | PDF upload, AI-assisted reading | src/pages/BookReader.tsx |
| Media | Drama/anime recommendations by level | src/pages/MediaRecommendations.tsx |
| Auth | Login/callback handling | src/pages/AuthCallback.tsx |

## Tech Decisions
| Decision | Choice | Rationale |
|----------|--------|-----------|
| AI text model | deepseek-v3.2 | User specified, cost-effective |
| AI image model | gemini-2.5-pro multimodal | Best for OCR/image understanding |
| Routing | React Router v6 | Standard SPA routing |
| Styling | Tailwind + custom CSS vars | Flexible theming |

## File Tree Plan
```
src/
  App.tsx                    # Router setup
  index.css                  # Global styles + sakura theme
  pages/
    Index.tsx                # Dashboard home
    Vocabulary.tsx           # Word search
    Grammar.tsx              # Grammar memory
    PhotoRecognition.tsx     # Photo OCR
    BookReader.tsx           # PDF reading
    MediaRecommendations.tsx # Drama/anime recs
    AuthCallback.tsx         # Auth callback (read-only)
  components/
    Layout.tsx               # Main layout with sidebar
    DailySentence.tsx        # Daily sentence widget
    StudyCalendar.tsx        # Study calendar widget
    JLPTLevelSelector.tsx    # Global level selector
    WordCard.tsx             # Vocabulary card component
    GrammarCard.tsx          # Grammar card component
```

## Implementation Guide
- Use createClient() from @metagptx/web-sdk for all backend calls
- client.ai.gentxt with stream:true for AI text generation
- client.ai.gentxt with multimodal content array for image OCR
- client.apiCall.invoke for PDF analysis endpoint
- client.entities.* for CRUD operations
- Auth: check client.auth.me() on mount, show login button if not authenticated