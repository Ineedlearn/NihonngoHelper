# Requirements & Progress

## Requirements Overview
Japanese Learning Assistant Web App with AI capabilities, beautiful Japanese-themed UI.

## User Stories
- As a learner, I can search Japanese vocabulary by JLPT level (N1-N5)
- As a learner, I can study grammar points filtered by JLPT level
- As a learner, I can upload photos to recognize Japanese text
- As a learner, I can upload and read Japanese books/PDFs with AI assistance
- As a learner, I can see daily Japanese sentences
- As a learner, I can get drama/anime recommendations by level
- As a learner, I can set and track daily study goals

## Task Breakdown
- [x] Set up global layout, theme, routing, and App.tsx
- [x] Build Dashboard/Home page with Japanese aesthetic (sakura theme, daily sentence, goals, calendar, new words)
- [x] Build Vocabulary search page with JLPT level filter and AI-powered search (deepseek-v3.2)
- [x] Build Grammar memory page with JLPT level filter and AI explanations (deepseek-v3.2)
- [x] Build Photo recognition page (upload image → OCR via gemini-2.5-pro multimodal)
- [x] Build Book reading page (upload PDF → AI-assisted reading via analyzepdf)
- [x] Build Media recommendations page (drama/anime by JLPT level, deepseek-v3.2)
- [x] Run lint and build checks

## Progress Log
- Tables created: vocabulary_items, grammar_items, daily_sentences, media_recommendations, study_goals
- Mock data inserted for daily_sentences (10 rows) and media_recommendations (10 rows)