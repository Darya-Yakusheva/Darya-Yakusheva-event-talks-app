# BigQuery Release Notes Explorer 🚀

A modern, highly polished web application that scrapes, parses, and visualizes the official BigQuery Release Notes. It features a premium, responsive dark-mode dashboard (inspired by Google Cloud aesthetics) and includes a custom mock Tweet composer that lets users instantly share specific updates with smart, automatic character-limit truncation.

---

## ✨ Features

* **📡 Live RSS Scraping & Caching**:
  * Fetches the latest Atom release feed directly from Google Cloud.
  * Employs a 5-minute server-side in-memory cache to guarantee lightning-fast response times.
  * Allows users to bypass cache and force a hard scrape using the **Refresh** button (complete with a loading spinner).
  * Implements fallback caching: if fetching the feed fails, the app serves the last successfully cached copy and notifies the user with a subtle warning.

* **📅 Interactive Timeline Layout**:
  * Groups updates chronologically with a clean connecting vertical timeline line.
  * Automatically parses and assigns categories with custom glowing color badges:
    * 🟢 **Feature** - Emerald Green
    * 🔵 **Changed** - Cloud Blue
    * 🟡 **Deprecation** - Amber Orange
    * 🔴 **Issue** - Crimson Red
    * 🟣 **Announcement** - Purple
    * 🔘 **General** - Slate Gray

* **🐦 Mock Tweet Composer**:
  * Click **Tweet** on any card to draft a message in a mockup container styled after Twitter/X.
  * **Smart Auto-Truncation**: Automatically slices the main update text to fit perfectly within the 280-character limit, ensuring that category prefixes, links, and hashtags are never cut off.
  * Real-time character count tracking with a color-changing progress ring (Green ➔ Yellow ➔ Red).
  * Toggle options to dynamically append/remove the Category, Date, original GCP documentation link, and hashtags (`#BigQuery #GCP`).
  * Easily copy the draft to your clipboard or push to Twitter/X instantly via Web Intent.

* **🔗 Note Deep-Linking & Highlights**:
  * Click the link icon on any note card to copy a unique hash link (e.g., `http://localhost:5000/#note-id`) directly to the clipboard.
  * Opening the page with a specific note hash automatically scrolls the feed directly to that card and triggers a blue glowing pulse focus animation.

* **🔍 Real-Time Search & Filters**:
  * Instant text search matching title headers, content descriptions, and dates.
  * Filter pills in the sidebar to toggle between specific release types. All pills feature live counts corresponding to the total notes in the feed.
  * Toggle sorting directions between **Newest First** and **Oldest First**.

---

## 🛠️ Tech Stack

* **Backend**: Python, Flask, `feedparser` (for RSS parsing), `beautifulsoup4` (for HTML parsing & data sanitization), `requests`.
* **Frontend**: Vanilla HTML5, Vanilla CSS3 (custom dark glassmorphic design system), Vanilla JavaScript (ES6+).
* **API Integrations**: Twitter/X Web Share Intent.

---

## 🚀 Setup & Installation

### Prerequisites
* Python 3.8+
* `pip`

### 1. Clone the repository
```bash
git clone git@github.com:Darya-Yakusheva/Darya-Yakusheva-event-talks-app.git
cd Darya-Yakusheva-event-talks-app
```

### 2. Set up virtual environment
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install dependencies
```bash
pip install -r requirements.txt
```

### 4. Run the server
```bash
python3 app.py
```
By default, the server will start in debug mode on **[http://localhost:5000](http://localhost:5000)**.

---

## 📁 Repository Structure
```
├── app.py                  # Main Flask application with caching and parsing APIs
├── requirements.txt        # Python package dependencies
├── README.md               # Project documentation
├── templates/
│   └── index.html          # Front-end structure & layout
└── static/
    ├── css/
    │   └── style.css       # Core layout, glassmorphic tokens, and animations
    └── js/
        └── app.js          # Interactive JavaScript, filtering, and composer logic
```

---

## 🤝 Contributing
Feel free to fork the repository, file issues, or open a pull request if you have ideas on how to improve the design or expand the feature set.
