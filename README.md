# 🎯 The Job Sniper

> A personal Command Center for job tracking, OSINT-based manager hunting, and automated outreach.

The Job Sniper is a powerful tool designed to supercharge your job search. It combines a Chrome Extension for easy tracking with a local Python backend that uses AI and OSINT techniques to find hiring managers and draft personalized emails.

## ✨ Features

- **One-Click Tracking**: Instantly save job details from LinkedIn, Indeed, etc., via the Chrome Extension.
- **Hiring Manager Discovery**:  Uses "Sherlock v2" Triangulated Search to find potential hiring managers on LinkedIn.
- **Automated Outreach**: Generates personalized email drafts in your Gmail using AI and customizable templates.
- **Smart Classification**: Scans your inbox to automatically update job statuses (Applied -> Interview/Rejected).
- **Analytics Dashboard**: Visualizes your application progress with a Streamlit dashboard.

## 🛠️ Tech Stack

| Component | Technology |
|-----------|------------|
| **Frontend** | Chrome Extension (Manifest V3), HTML/CSS/JS |
| **Backend** | Python FastAPI |
| **Database** | JSON (Flat-file storage) |
| **AI/LLM** | Google Gemini 1.5 Flash |
| **Search** | Serper.dev (Google Search API) |
| **Visualization** | Streamlit |

## 🚀 Quick Start

### 1. Prerequisites

- Python 3.9+
- A Google Cloud Project with Gmail API enabled
- API Keys for [Serper.dev](https://serper.dev/) and [Google Gemini](https://ai.google.dev/)

### 2. Installation

1.  **Clone the repository** (if you haven't already):
    ```bash
    git clone <your-repo-url>
    cd Job-Tracker
    ```

2.  **Install Python dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

3.  **Configure Environment**:
    Create a `.env` file in the root directory:
    ```bash
    SERPER_API_KEY=your_serper_key
    GEMINI_API_KEY=your_gemini_key
    ```

4.  **Setup Gmail Credentials**:
    - Download your `credentials.json` from Google Cloud Console (OAuth 2.0 Client ID).
    - Place it in the root directory.

### 3. Running the Application

1.  **Start the Backend**:
    ```bash
    uvicorn main:app --reload
    ```
    The API will run at `http://localhost:8000`.

2.  **Load the Chrome Extension**:
    - Open Chrome -> `chrome://extensions/`
    - Enable **Developer mode**.
    - Click **Load unpacked** and select the `extension/` folder.

3.  **Start the Dashboard** (Optional):
    ```bash
    streamlit run dashboard.py
    ```

## 📖 Usage

1.  **Track a Job**: Navigate to a job post and click the extension icon. Hit "Track Job".
2.  **Find Managers**: Paste the Job Description in the extension and click "Find Managers".
3.  **Draft Email**: Select a manager and click "Create Draft". Authorize Gmail if asked.
4.  **Auto-Update**: The backend periodically scans your inbox for replies to update job statuses.

## 📂 Project Structure

```
Job-Tracker/
├── main.py              # FastAPI backend & Logic
├── models.py            # Data models
├── jobs.json            # Local database
├── dashboard.py         # Analytics UI
├── extension/           # Chrome Extension files
├── .env                 # Secrets (Excluded)
└── requirements.txt     # Python deps
```

## ⚠️ Privacy Note

This tool runs locally. Your data (`jobs.json`, tokens) stays on your machine. Be careful not to commit `credentials.json`, `token.json`, or `.env` to a public repository.
