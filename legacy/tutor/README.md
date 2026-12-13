# Classroom AI Tutor (Streamlit prototype)

This is a working prototype that lives in `legacy/tutor/`. Per `docs/architecture.md`,
its question-generation logic will later move into the LMS's AI Learning Assistant
module, and then this Streamlit version retires.

The **Classroom AI Tutor** is a small web app for students. It writes a practice
question tied to a specific course standard, the student types an answer, and the
app grades it with friendly feedback and a model answer. It uses Anthropic's latest
Claude model (`claude-opus-5-5`) and works on phones, tablets and computers.

### What you need

- A computer with **Python 3.10 or newer**. Check by opening a terminal
  (Windows: *Command Prompt*; Mac: *Terminal*) and typing `python --version`
  (on Mac/Linux try `python3 --version`). If it is missing, install it from
  [python.org/downloads](https://www.python.org/downloads/) and, on Windows,
  tick **"Add Python to PATH"** during setup.
- An **Anthropic API key**. Sign in at [console.anthropic.com](https://console.anthropic.com),
  open **API Keys**, and create one. It starts with `sk-ant-`. Keep it private:
  usage is billed to your account.

### Step by step

1. **Download the code.** On the GitHub page click **Code > Download ZIP** and unzip it,
   or run `git clone https://github.com/deresse1998/Learning-Management-System.git`.
2. **Open a terminal in the tutor's folder.**
   ```
   cd Learning-Management-System/legacy/tutor
   ```
3. **Create a virtual environment** (a private box for this app's packages):
   - Windows: `python -m venv .venv` then `.venv\Scripts\activate`
   - Mac/Linux: `python3 -m venv .venv` then `source .venv/bin/activate`

   You should now see `(.venv)` at the start of the terminal line.
4. **Install the packages:**
   ```
   pip install -r requirements.txt
   ```
5. **Start the app:**
   ```
   streamlit run app.py
   ```
   Your browser opens at `http://localhost:8501`. If it does not, copy that address into your browser.
6. **Use it.**
   1. In the left sidebar, paste your API key (on a phone, tap **>>** at the top left to open it).
   2. Pick a **Course**, **Competency** and **Standard**, and a difficulty.
   3. Tap **New question**, type an answer, and tap **Submit answer**.

To stop the app, go back to the terminal and press **Ctrl + C**. Next time, only
steps 2, 3 (just the `activate` part) and 5 are needed.

### Optional: save your key so you don't paste it every time

Create a file `legacy/tutor/.streamlit/secrets.toml` containing:

```toml
ANTHROPIC_API_KEY = "sk-ant-your-key-here"
```

The app fills the key in for you. This file is listed in `.gitignore`, so it is never
uploaded to GitHub. Never put your key in `app.py`. Setting an `ANTHROPIC_API_KEY`
environment variable works too.

### Optional: open it on students' phones

While the app runs, Streamlit prints a **Network URL** (like `http://192.168.1.20:8501`).
Phones on the same Wi-Fi can open that address. Students then use your API key, so only
share it in class. If you'd rather each student use their own key, leave `secrets.toml` out.

### Course standards

The tutor reads every course file in the repository's top-level `standards/` folder
(one `<CODE>.json` per course; the format, sources and change rules are in
`standards/README.md`). In the sidebar you pick a course, a competency, and a
learning outcome.

- **Provisional outcomes are always labelled.** A course counts as official only when
  its file says `"official": true` (or `"status": "official"`). Any other course shows
  "(provisional)" in the course list, and a "Provisional, not an official TCSG standard"
  banner and tag on the question and on the grade. Claude is also told never to call
  those outcomes official.
- **Every question and grade carries its ids.** Each one shows the course code and
  learning outcome id it was generated for, and grading uses those same ids.
- For official courses, the source (authority, catalog year, link) is shown under the outcome.

The loader also accepts a flat CSV (`course_code,course_title,competency_id,competency_title,outcome_id,outcome_text`),
but a CSV has no approval status, so its outcomes are always shown as provisional.

After changing a standards file, restart the app (Ctrl + C, then `streamlit run app.py`).
If a file has a mistake, the sidebar shows a warning naming it and the rest still loads.

### Troubleshooting

| Problem | Fix |
|---|---|
| `streamlit: command not found` | Activate the virtual environment (step 3), or run `python -m streamlit run app.py`. |
| "That API key was not accepted" | Re-copy the key from console.anthropic.com; check your account has credit. |
| `pip` not found | Use `python -m pip install -r requirements.txt`. |
| Port 8501 already in use | Run `streamlit run app.py --server.port 8502`. |
