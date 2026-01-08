# AI Wiki Quiz Generator

Full-stack application that scrapes Wikipedia articles, generates multiple-choice quizzes using Google Gemini AI, stores results in a database, and provides a clean React UI with quiz-taking capabilities.

## Screenshots

### Quiz Generation Page (Tab 1)
![Quiz Generation Page](https://i.ibb.co/tpfQG9pw/Screenshot-2025-11-07-091126.png)

The quiz generation page allows users to input a Wikipedia URL, validate it, and generate interactive quizzes with AI-powered questions.

### History Page (Tab 2)
![History Page](https://i.ibb.co/rRPKBk8t/Screenshot-2025-11-07-091323.png)

The history page displays all previously generated quizzes in a table format, sorted by ID in ascending order, with options to view quiz details.

### Quiz Display with Questions
![Quiz Display](https://i.ibb.co/Ng2wZmzq/Screenshot-2025-11-07-085700.png)

Shows the generated quiz with questions, multiple-choice options, correct answers, explanations, and difficulty levels organized by sections.



## Features

### Core Features
- ✅ **Wikipedia Article Scraping** - Extracts content from Wikipedia URLs using BeautifulSoup
- ✅ **AI Quiz Generation** - Generates 5-10 multiple-choice questions using Gemini AI
- ✅ **Key Entity Extraction** - Identifies people, organizations, and locations from articles
- ✅ **Section-wise Grouping** - Questions organized by article sections
- ✅ **Database Storage** - Stores quizzes in MySQL/PostgreSQL (SQLite fallback)
- ✅ **History View** - Browse and view all previously generated quizzes
- ✅ **Take Quiz Mode** - Interactive quiz mode with scoring and results

### Bonus Features
- ✅ **URL Validation & Preview** - Auto-fetches article title before processing
- ✅ **Caching** - Prevents duplicate scraping of the same URL
- ✅ **Raw HTML Storage** - Stores original HTML for reference and debugging
- ✅ **Quiz Scoring** - Real-time scoring with percentage and color-coded results
- ✅ **Section Organization** - Questions grouped by article sections in UI

## Tech Stack
- **Backend:** FastAPI, SQLAlchemy, Google Generative AI SDK
- **Database:** MySQL/PostgreSQL (defaults to SQLite if `DATABASE_URL` not set)
- **Frontend:** React (Vite) + Tailwind CSS
- **LLM:** Google Gemini (via Google Generative AI SDK)
- **Scraping:** BeautifulSoup4

## Setup

### 1) Backend

Create `backend/.env` with:

```
GEMINI_API_KEY="<your_gemini_api_key>"
DATABASE_URL="mysql+pymysql://user:password@localhost:3306/quizdb"
```

Install and run:

```
cd backend
python -m venv .venv
. .venv/Scripts/activate  # Windows PowerShell
pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at `http://localhost:8000`.

### API Endpoints

- `GET /models` → Lists available Gemini models and selected fast model
- `POST /validate_url` → Validates Wikipedia URL and returns article title preview
  - Body: `{ "url": "https://en.wikipedia.org/wiki/..." }`
  - Returns: `{ "valid": true, "title": "...", "exists": false, ... }`
- `POST /generate_quiz` → Generates or retrieves quiz for a Wikipedia URL
  - Body: `{ "url": "https://en.wikipedia.org/wiki/..." }`
  - Returns: Full quiz JSON with questions, key entities, sections, and related topics
  - **Note:** Automatically caches results - returns existing quiz if URL was previously processed
- `GET /history` → Returns list of all previously generated quizzes
  - Returns: Array of `{ "id", "url", "title", "date_generated" }`
- `GET /quiz/{id}` → Retrieves full quiz JSON by ID
  - Returns: Complete quiz data including all questions and metadata

### 2) Frontend

```
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173`.

Optionally set `VITE_API_BASE` in `frontend/.env` if your backend isn't on `http://localhost:8000`.

## API Response Structure

The `/generate_quiz` endpoint returns JSON in the following format:

```json
{
  "id": 1,
  "url": "https://en.wikipedia.org/wiki/Alan_Turing",
  "title": "Alan Turing",
  "summary": "Article summary...",
  "key_entities": {
    "people": ["Alan Turing", "..."],
    "organizations": ["University of Cambridge", "..."],
    "locations": ["United Kingdom", "..."]
  },
  "sections": ["Early life", "World War II", "Legacy"],
  "questions": [
    {
      "question": "Question text?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": "Correct answer",
      "explanation": "Explanation text",
      "difficulty": "easy|medium|hard",
      "section": "Section name"
    }
  ],
  "related_topics": ["Topic 1", "Topic 2", "..."]
}
```

## Testing

### Sample Data
Example Wikipedia URLs and their corresponding JSON outputs are available in the [`sample_data/`](./sample_data/) folder:
- `urls.txt` - List of tested Wikipedia URLs
- `example_outputs/` - JSON files with API responses

### Test the API

```bash
# Validate a URL
curl -X POST http://localhost:8000/validate_url \
  -H "Content-Type: application/json" \
  -d '{"url": "https://en.wikipedia.org/wiki/Alan_Turing"}'

# Generate a quiz
curl -X POST http://localhost:8000/generate_quiz \
  -H "Content-Type: application/json" \
  -d '{"url": "https://en.wikipedia.org/wiki/Alan_Turing"}'

# Get history
curl http://localhost:8000/history

# Get specific quiz
curl http://localhost:8000/quiz/1
```

## Notes
- CORS is enabled for all origins for local development.
- The backend auto-detects a fast Gemini model (prefers `gemini-2.5-flash` when available).
- Error handling covers invalid URLs, scraping failures, LLM errors, and DB issues.
- **Caching:** Duplicate URLs return existing quiz without re-scraping or re-generating.
- **Raw HTML:** Original HTML is stored in the database for reference (not exposed via API).

## Prompt Templates

The LangChain prompt templates used for quiz and related-topic generation are documented in [`PROMPT_TEMPLATES.md`](./PROMPT_TEMPLATES.md). This includes:
- System and user prompt templates
- Complete LangChain implementation examples
- Prompt design rationale
- Testing examples

**Note:** The current implementation uses Google Generative AI SDK directly for better performance, but LangChain-compatible templates are provided for reference and future use.

## Project Structure

```
ai-quiz-generator/
├── backend/
│   ├── main.py              # FastAPI application and endpoints
│   ├── models.py            # SQLAlchemy database models
│   ├── database.py          # Database configuration
│   ├── scraper.py           # Wikipedia scraping logic
│   ├── llm_quiz_generator.py # AI quiz generation
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main app component
│   │   ├── tabs/            # Tab components (Generate, History)
│   │   ├── components/      # Reusable components (QuizDisplay, Modal, etc.)
│   │   └── services/        # API service functions
│   └── package.json         # Node dependencies
├── sample_data/             # Example URLs and JSON outputs
│   ├── urls.txt
│   └── example_outputs/
├── PROMPT_TEMPLATES.md      # LangChain prompt templates documentation
└── README.md                # This file
```

## Database Schema

The `quizzes` table stores:
- `id` - Primary key
- `url` - Wikipedia URL (indexed for caching)
- `title` - Article title
- `summary` - Article summary
- `quiz_json` - Complete quiz data (JSON)
- `raw_html` - Original HTML content (for reference)
- `date_generated` - Timestamp

## Frontend Features

### Tab 1: Generate Quiz
- URL input with real-time validation
- Article title preview before generation
- Card-based quiz display
- "View" and "Take Quiz" modes
- Section-wise question grouping
- Key entities display (people, organizations, locations)
- Related topics suggestions

### Tab 2: History
- Table view of all generated quizzes
- Click "Details" to view full quiz in modal
- Sorted by date (newest first)

### Take Quiz Mode
- Interactive question answering
- Real-time progress tracking
- Score calculation with percentage
- Color-coded results (green/yellow/red)
- Correct/incorrect answer indicators
- Detailed explanations for each question

## Database Migration

If you have an existing database and need to add the `raw_html` column, run the migration script:

```bash
cd backend
python migrate_add_raw_html.py
```

Or manually add the column using SQL:

**PostgreSQL:**
```sql
ALTER TABLE quizzes ADD COLUMN raw_html TEXT;
```

**MySQL:**
```sql
ALTER TABLE quizzes ADD COLUMN raw_html TEXT;
```

**SQLite:**
```sql
ALTER TABLE quizzes ADD COLUMN raw_html TEXT;
```

## Development

### Backend Development
```bash
cd backend
python -m venv .venv
. .venv/Scripts/activate  # Windows
source .venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend Development
```bash
cd frontend
npm install
npm run dev
```

## License

This project is created for educational purposes.


#   A I - W i k i - Q u i z - G e n e r a t o r - A p p  
 #   A I - W i k i - Q u i z - G e n e r a t o r - A p p  
 