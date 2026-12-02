import traceback
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from resume_parser import extract_text
from analyzer import analyze

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/analyze")
async def analyze_resume(resume: UploadFile = File(...), jd: str = Form(...)):
    try:
        text = extract_text(resume.file)
        if not text:
            return {"error": "Could not read text from this PDF"}
        return analyze(text, jd)
    except Exception as e:
        traceback.print_exc()                          # full error in the terminal
        return {"error": f"{type(e).__name__}: {e}"}   # error message in the browser