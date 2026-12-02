import { useEffect, useRef, useState } from "react";
import "./App.css";

const API_URL = "http://127.0.0.1:8000/analyze";

const SAMPLES = {
  "Python developer":
    "Looking for a Python developer with React, SQL, REST API design, Docker and Git experience.",
  "Data analyst":
    "Data analyst role needing SQL, Python (pandas), Power BI, statistics and clear communication of insights.",
  "ML engineer":
    "ML engineer with Python, scikit-learn, PyTorch, model deployment, FastAPI and cloud experience.",
};

const STEPS = [
  "Reading your PDF",
  "Comparing it with the job description",
  "Writing safe improvements",
];

const grade = (s) =>
  s >= 80 ? "Strong match" : s >= 60 ? "Good match" : s >= 40 ? "Needs work" : "Weak match";

// ---- tiny word-level diff: removed words get struck through, new words get highlighted
const words = (t) => t.split(/\s+/).filter(Boolean);
const norm = (w) => w.toLowerCase().replace(/[^a-z0-9+#.]/g, "");

function Diff({ before, after }) {
  const inBefore = new Set(words(before).map(norm));
  const inAfter = new Set(words(after).map(norm));
  return (
    <>
      <p className="line was">
        <b>Current: </b>
        {words(before).map((w, i) =>
          inAfter.has(norm(w)) ? <span key={i}>{w} </span> : <del key={i}>{w} </del>
        )}
      </p>
      <p className="line now">
        <b>Suggested: </b>
        {words(after).map((w, i) =>
          inBefore.has(norm(w)) ? <span key={i}>{w} </span> : <ins key={i}>{w} </ins>
        )}
      </p>
    </>
  );
}

// ---- animated score ring (counts up once when results arrive)
function Score({ value }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setN(value);
      return;
    }
    setN(0);
    if (value <= 0) return;
    const id = setInterval(() => {
      setN((c) => {
        if (c >= value) { clearInterval(id); return c; }
        return c + 1;
      });
    }, 14);
    return () => clearInterval(id);
  }, [value]);

  const R = 52;
  const C = 2 * Math.PI * R;
  const tone = value >= 70 ? "good" : value >= 45 ? "mid" : "low";

  return (
    <div className={`score ${tone}`} role="img" aria-label={`Match score ${value} out of 100`}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={R} className="track" />
        <circle
          cx="60" cy="60" r={R} className="bar"
          transform="rotate(-90 60 60)"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - n / 100)}
        />
      </svg>
      <div className="num"><b>{n}</b><span>out of 100</span></div>
    </div>
  );
}

export default function App() {
  const [file, setFile] = useState(null);       // the PDF the user picks
  const [jd, setJd] = useState("");             // job description text
  const [result, setResult] = useState(null);   // analysis from the backend
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);          // which loading step is active
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);      // is a file being dragged over the drop zone
  const [copied, setCopied] = useState(null);   // index of the rewrite just copied
  const inputRef = useRef(null);
  const outRef = useRef(null);

  // on small screens, bring the results into view when they start or arrive
  useEffect(() => {
    if ((result || loading) && window.innerWidth < 860)
      outRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result, loading]);

  // move through the loading steps while waiting for the backend
  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 2500);
    return () => clearInterval(id);
  }, [loading]);

  function pick(f) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      setError("That file is not a PDF. Export your resume as a PDF and try again.");
      return;
    }
    setFile(f);
    setError("");
  }

  async function analyze() {
    if (loading) return;
    if (!file) return setError("Add your resume as a PDF first.");
    if (jd.trim().length < 20) return setError("Paste a longer job description (a sentence or two at least).");

    setError("");
    setResult(null);
    setLoading(true);

    const form = new FormData();                // package the file + text together
    form.append("resume", file);
    form.append("jd", jd);

    try {
      const res = await fetch(API_URL, { method: "POST", body: form });
      const data = await res.json();
      if (data.error) setError(data.error);
      else setResult(data);
    } catch {
      setError("Could not reach the backend. Start it with: uvicorn main:app --reload");
    }
    setLoading(false);
  }

  function copy(text, i) {
    navigator.clipboard.writeText(text);
    setCopied(i);
    setTimeout(() => setCopied(null), 1500);
  }

  function reset() {
    setResult(null);
    setFile(null);
    setError("");
  }

  const total = result ? result.matched_skills.length + result.missing_skills.length : 0;
  const rate = total ? Math.round((result.matched_skills.length / total) * 100) : 0;

  return (
    <main className="page">
      <header className="hero">
        <div className="hero-in">
          <div>
            <p className="brand"><span className="logo" aria-hidden="true" />Resume Analyzer</p>
            <h1>Find out what a recruiter would flag in your resume</h1>
            <p className="sub">
              Upload your PDF, paste the job description, and get a match score, the skills
              you are missing, and rewrites that stay honest.
            </p>
          </div>
          <div className="sheet" aria-hidden="true">
            <i className="name" />
            <i style={{ width: "60%" }} />
            <i className="hi" style={{ width: "92%", "--d": "0.3s" }} />
            <i style={{ width: "78%" }} />
            <i className="hi" style={{ width: "64%", "--d": "0.5s" }} />
            <i className="pen" style={{ width: "72%" }} />
            <i style={{ width: "88%" }} />
            <i className="hi" style={{ width: "50%", "--d": "0.7s" }} />
            <span className="stamp"><b>82</b><small>Good match</small></span>
          </div>
        </div>
      </header>

      <div className="grid">
        {/* ---------- left: inputs ---------- */}
        <section className="input" aria-label="Resume and job description">
          <div
            className={`drop ${drag ? "over" : ""} ${file ? "has" : ""}`}
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current.click()}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
          >
            <input
              ref={inputRef} type="file" accept=".pdf" hidden
              onChange={(e) => pick(e.target.files[0])}
            />
            <svg className="up" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 16V5m0 0-4 4m4-4 4 4M5 19h14" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {file ? (
              <>
                <b>{file.name}</b>
                <span>{Math.max(1, Math.round(file.size / 1024))} KB. Click to replace.</span>
              </>
            ) : (
              <>
                <b>Drop your resume here</b>
                <span>PDF only, or click to browse.</span>
              </>
            )}
          </div>

          <label htmlFor="jd">Job description</label>
          <div className="samples">
            <span>Try a sample:</span>
            {Object.entries(SAMPLES).map(([name, text]) => (
              <button key={name} type="button" onClick={() => setJd(text)}>{name}</button>
            ))}
          </div>
          <textarea
            id="jd" rows={8} value={jd}
            placeholder="Paste the job description here..."
            onChange={(e) => setJd(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey) && analyze()}
          />
          <div className="meta">
            <span>{jd.length} characters</span>
            <span>Ctrl + Enter to analyze</span>
          </div>

          <button className="go" onClick={analyze} disabled={loading}>
            {loading ? `${STEPS[step]}...` : "Analyze resume"}
          </button>
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        {/* ---------- right: results ---------- */}
        <section className="output" aria-live="polite" ref={outRef}>
          {!loading && !result && (
            <div className="empty">
              <h2>Your results show up here</h2>
              <p>Add your resume and a job description, then press Analyze. You get three things:</p>
              <ul className="preview">
                <li>
                  <span className="mini-ring">82</span>
                  <div><b>A match score</b><span>How well your resume fits the job, out of 100.</span></div>
                </li>
                <li>
                  <span className="mini-chips"><em className="hl">Python</em><em className="miss">Docker</em></span>
                  <div><b>Skills found and missing</b><span>See what the job asks for that your resume does not show.</span></div>
                </li>
                <li>
                  <span className="mini-diff"><del>Built app</del><ins>Built a REST app</ins></span>
                  <div><b>Honest rewrites</b><span>Stronger wording that never adds a skill you do not have.</span></div>
                </li>
              </ul>
            </div>
          )}

          {loading && (
            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s} className={i < step ? "done" : i === step ? "active" : ""}>{s}</li>
              ))}
            </ol>
          )}

          {result && (
            <>
              <div className="head">
                <Score value={result.match_score} />
                <div className="verdict">
                  <h2>{grade(result.match_score)}</h2>
                  <p>
                    {result.matched_skills.length} of {total} skills from the job are in your resume.
                  </p>
                  <div className="rate" aria-hidden="true"><i style={{ width: `${rate}%` }} /></div>
                </div>
              </div>

              <div className="sec">
                <h3>Found in your resume <em className="count">{result.matched_skills.length}</em></h3>
                {result.matched_skills.length ? (
                  <ul className="chips">
                    {result.matched_skills.map((s) => <li key={s} className="hl">{s}</li>)}
                  </ul>
                ) : (
                  <p className="hint">None yet. Add the skills the job asks for, if you have them.</p>
                )}
              </div>

              <div className="sec">
                <h3>Not found in your resume <em className="count">{result.missing_skills.length}</em></h3>
                {result.missing_skills.length ? (
                  <>
                    <p className="hint">Add these only if you really have the skill.</p>
                    <ul className="chips">
                      {result.missing_skills.map((s) => <li key={s} className="miss">{s}</li>)}
                    </ul>
                  </>
                ) : (
                  <p className="hint">None. Your resume covers every skill the job asks for.</p>
                )}
              </div>

              <div className="sec">
                <h3>Suggested rewrites <em className="count">{result.improvements.length}</em></h3>
                {result.improvements.length ? (
                  result.improvements.map((imp, i) => (
                    <div className="fix" key={i}>
                      <Diff before={imp.before} after={imp.after} />
                      <button
                        className={`copy ${copied === i ? "done" : ""}`}
                        onClick={() => copy(imp.after, i)}
                      >
                        {copied === i ? "Copied" : "Copy rewrite"}
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="hint">
                    No safe rewrites this time. Every suggestion would have added a skill
                    that is not in your resume.
                  </p>
                )}
              </div>

              <button className="again" onClick={reset}>Analyze another resume</button>
            </>
          )}
        </section>
      </div>
      <footer className="foot">
  Built with React, FastAPI and the Google Gemini API. Your resume text is sent to Gemini for analysis and is not saved by this app.
</footer>
    </main>
  );
}