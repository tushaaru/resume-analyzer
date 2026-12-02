import os, json
from typing import List
from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel, Field

load_dotenv()                                   
client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

PROMPT = """
You are an expert technical recruiter.
Compare the RESUME with the JOB DESCRIPTION.

Rules:
- Use ONLY information present in the resume. Do not invent skills.
- Reply with JSON only, no extra text.

JSON format:
{{
  "match_score": <integer 0-100>,
  "matched_skills": [<strings>],
  "missing_skills": [<strings>],
  "improvements": [{{"before": <string>, "after": <string>}}]
}}

RESUME:
{resume}

JOB DESCRIPTION:
{jd}
"""

class Improvement(BaseModel):
    before: str
    after: str

class Analysis(BaseModel):
    match_score: int = Field(ge=0, le=100)     
    matched_skills: List[str]
    missing_skills: List[str]
    improvements: List[Improvement]

def call_llm(resume: str, jd: str) -> str:
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",             
        contents=PROMPT.format(resume=resume, jd=jd),
    )
    return response.text

def analyze(resume: str, jd: str) -> Analysis:
    raw = call_llm(resume, jd)
    raw = raw.replace("```json", "").replace("```", "").strip()   
    data = json.loads(raw)                                        
    result = Analysis(**data)                                    

    missing = [s.lower() for s in result.missing_skills]
    safe = []
    for imp in result.improvements:
        after = imp.after.lower()
        if not any(skill in after for skill in missing):        
            safe.append(imp)
    result.improvements = safe
    return result                    