# Resume Analyzer

An AI-powered web app that compares a resume with a job description. It gives a match score, shows which skills are found and missing, and suggests rewrites that never add skills the candidate does not have.

Built with **React**, **FastAPI** and the **Google Gemini API**.

![Resume Analyzer screenshot](docs/screenshot.png)

## Features

- Upload a resume as a PDF by drag and drop or file browser
- Paste any job description, or try one of the built-in samples
- Match score out of 100 with an animated ring and a short verdict
- Skills found in the resume and skills missing from it
- Suggested rewrites of weak lines, shown as a word-level diff (removed words struck through, new words highlighted) with a copy button
- Honest output: a code check removes any rewrite that mentions a skill missing from the resume
- Clear error and loading states, and a responsive layout for phones

## Tech stack

| Layer | Technology |
|-------|-----------|
| Frontend | React (Vite), plain CSS |
| Backend | Python, FastAPI, Uvicorn |
| PDF parsing | pdfplumber |
| Validation | Pydantic |
| AI | Google Gemini API (`google-genai` SDK) |

## How it works

```
React UI  ->  FastAPI  ->  extract text from PDF  ->  Gemini API
   ^                                                      |
   |                                                      v
   +------  validated JSON  <-  guard against invented skills
```

1. The user uploads a PDF and pastes a job description in the React app.
2. The frontend sends both to the FastAPI `/analyze` endpoint as form data.
3. The backend extracts the resume text with pdfplumber.
4. A structured prompt asks Gemini to compare the resume with the job description and reply in JSON only.
5. Pydantic validates the JSON, and a guard removes any rewrite that mentions a missing skill.
6. The frontend shows the score, skills and rewrites.

## Project structure

```
resume-analyzer/
├── backend/
│   ├── main.py            # FastAPI app and /analyze endpoint
│   ├── analyzer.py        # prompt, Gemini call, validation and guard
│   ├── resume_parser.py   # PDF to text
│   ├── requirements.txt
│   └── .env.example       # copy to .env and add your key
├── frontend/
│   ├── src/
│   │   ├── App.jsx        # UI and logic
│   │   └── App.css        # styles
│   └── package.json
├── docs/
│   └── screenshot.png
└── README.md
```

## Getting started

### Prerequisites

- Python 3.10 or newer
- Node.js 18 or newer
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com)

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/resume-analyzer.git
cd resume-analyzer
```

### 2. Set up the backend

```bash
cd backend
python -m venv venv
```

Activate the virtual environment:

| OS | Command |
|----|---------|
| Windows (PowerShell) | `.\venv\Scripts\Activate.ps1` |
| Windows (CMD) | `venv\Scripts\activate.bat` |
| macOS / Linux | `source venv/bin/activate` |

Install the dependencies:

```bash
pip install -r requirements.txt
```

Create your environment file:

```bash
# Windows
copy .env.example .env
# macOS / Linux
cp .env.example .env
```

Open `.env` and set your key, with no quotes and no spaces around `=`:

```
GEMINI_API_KEY=your_key_here
```

Start the server:

```bash
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000`, and interactive docs are at `http://127.0.0.1:8000/docs`.

### 3. Set up the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## API reference

### `POST /analyze`

Request: `multipart/form-data`

| Field | Type | Description |
|-------|------|-------------|
| `resume` | file | Resume as a text-based PDF |
| `jd` | string | Job description text |

Example response:

```json
{
  "match_score": 70,
  "matched_skills": ["Python", "React", "SQL", "Git"],
  "missing_skills": ["Docker"],
  "improvements": [
    {
      "before": "Built a REST backend supporting PDF and DOCX files",
      "after": "Built a FastAPI REST backend supporting PDF and DOCX file ingestion"
    }
  ]
}
```

If the PDF has no readable text, or the model call fails, the response contains an `error` message instead.

## Design decisions

- **Structured JSON output.** The prompt asks for JSON only, and Pydantic rejects anything that does not match the expected fields and the 0 to 100 score range.
- **No invented skills.** The prompt forbids adding skills, and a second check in code drops any rewrite that mentions a skill listed as missing. The model is not trusted blindly.
- **One place for the model name.** The model is set in `analyzer.py`, so it is easy to update when Google retires a model.
- **Secrets stay local.** The API key lives in `.env`, which is excluded by `.gitignore`.

## Privacy

The app does not save resumes or analysis results. The resume text is sent to the Google Gemini API to produce the analysis, so do not upload documents you are not comfortable sharing. A production version would need user consent and a privacy notice.

## Limitations

- Scanned or image-only PDFs have no extractable text, so they are not supported (OCR could be added).
- Scores come from a language model and can vary slightly between runs.
- Only PDF resumes are supported at the moment.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| `ModuleNotFoundError` | The virtual environment is not active, or run `pip install -r requirements.txt` again |
| `KeyError: 'GEMINI_API_KEY'` | Check that `backend/.env` exists and has the key, then restart Uvicorn |
| Model not found (404) | Update the `model=` value in `analyzer.py` to a currently available Gemini model |
| `429` or quota error | Free-tier limit reached, wait a minute and try again |
| CORS error in the browser | Make sure the frontend address is listed in `allow_origins` in `main.py` |
| "Could not reach the backend" | Start Uvicorn and check that it is running on port 8000 |

## Future improvements

- History dashboard that saves past analyses in a database
- ATS-friendliness check (headings, length, formatting)
- Tailored cover letter generation
- Support for DOCX resumes and OCR for scanned PDFs
- Evaluation against human reviewer scores on a set of test resumes

## Author

**[Your Name]**, [Your College], [Your Branch] (final year project)

[GitHub](https://github.com/<your-username>) | [LinkedIn](https://linkedin.com/in/<your-profile>)

## License

Add a license of your choice (for example MIT) or remove this section.
