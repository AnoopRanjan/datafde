# Data + AI + FDE Learning Academy — 35-Day Career Transformation

A FastAPI + SQLite + Bootstrap 5 learning platform tailored for an experienced IT architect (13.5 years in .NET, Azure, Cloud Architecture, App Modernization & Technical Leadership) transitioning into:

- Forward Deployed Engineer (FDE)
- AI Solution Architect
- Azure Data Architect
- Data Engineering Advisor
- Enterprise AI Technical Consultant
- Data and AI Technical Advisor

## Quick Start (No Batch Files Required)

```bash
pip install -r requirements.txt
python main.py
```

Open `http://127.0.0.1:8000` in your browser. On first startup, `main.py` automatically creates `academy.db` (SQLite) and populates all tracks, modules, Mermaid diagrams, quizzes, verified YouTube videos/playlists, official learning resources, certifications, and the 35-day roadmap.

### Optional: Live YouTube Data API v3 Integration

Set `YOUTUBE_API_KEY` in your environment before running `python main.py`, or save it directly in **Settings & APIs** (`/settings`) inside the web UI. When no API key is set, the Video Academy operates smoothly using the verified curated catalog and topic-specific YouTube search links.

## Running Tests

```bash
pytest -v
```
