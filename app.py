import time
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
CACHE_TIMEOUT = 300  # 5 minutes in seconds

# Simple in-memory cache
feed_cache = {
    "data": None,
    "last_fetched": 0,
    "is_stale": True
}

def fetch_and_parse_feed():
    """Fetches the XML feed and parses it into structured release note items."""
    try:
        # Fetch raw content with a timeout
        response = requests.get(FEED_URL, timeout=15)
        response.raise_for_status()
        
        # Parse XML with feedparser
        feed = feedparser.parse(response.content)
        
        parsed_notes = []
        for entry in feed.entries:
            date_str = entry.get('title', 'Unknown Date')
            entry_link = entry.get('link', 'https://cloud.google.com/bigquery/docs/release-notes')
            entry_id = entry.get('id', '')
            updated_iso = entry.get('updated', '')
            
            summary_html = entry.get('summary', '')
            if not summary_html:
                continue
                
            soup = BeautifulSoup(summary_html, 'html.parser')
            headers = soup.find_all('h3')
            
            # If no h3 section headers exist, treat the entire summary as a single note
            if not headers:
                content_text = soup.get_text().strip()
                parsed_notes.append({
                    "id": f"{entry_id}-0",
                    "date": date_str,
                    "updated_iso": updated_iso,
                    "type": "General",
                    "content_html": summary_html,
                    "content_text": content_text,
                    "link": entry_link
                })
                continue
            
            # Extract content sections between h3 headers
            for index, h3 in enumerate(headers):
                note_type = h3.text.strip()
                
                # Gather sibling nodes until the next h3 tag
                content_elements = []
                sibling = h3.next_sibling
                while sibling and sibling.name != 'h3':
                    content_elements.append(str(sibling))
                    sibling = sibling.next_sibling
                
                content_html = "".join(content_elements).strip()
                temp_soup = BeautifulSoup(content_html, 'html.parser')
                content_text = temp_soup.get_text().strip()
                
                # Clean up multiple newlines or spaces in text
                content_text = " ".join(content_text.split())
                
                parsed_notes.append({
                    "id": f"{entry_id}-{index}",
                    "date": date_str,
                    "updated_iso": updated_iso,
                    "type": note_type,
                    "content_html": content_html,
                    "content_text": content_text,
                    "link": entry_link
                })
                
        return parsed_notes
    except Exception as e:
        print(f"Error fetching/parsing feed: {e}")
        raise e

def get_release_notes(force_refresh=False):
    """Retrieves release notes, utilizing the cache if valid."""
    now = time.time()
    
    # If forced refresh, or cache is empty, or cache has expired
    if force_refresh or not feed_cache["data"] or (now - feed_cache["last_fetched"] > CACHE_TIMEOUT):
        try:
            print("Fetching fresh data from BigQuery feed...")
            notes = fetch_and_parse_feed()
            feed_cache["data"] = notes
            feed_cache["last_fetched"] = now
            feed_cache["is_stale"] = False
        except Exception as e:
            # If fetch fails but we have cached data, fall back to cache
            if feed_cache["data"]:
                print("Fetch failed. Falling back to cached release notes.")
                feed_cache["is_stale"] = True
            else:
                raise e
                
    return {
        "notes": feed_cache["data"],
        "last_fetched": feed_cache["last_fetched"],
        "is_stale": feed_cache["is_stale"]
    }

@app.route("/")
def index():
    """Serves the main application page."""
    return render_template("index.html")

@app.route("/api/notes")
def api_notes():
    """API endpoint to retrieve release notes as JSON."""
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    try:
        result = get_release_notes(force_refresh=force_refresh)
        return jsonify({
            "status": "success",
            "notes": result["notes"],
            "last_fetched": result["last_fetched"],
            "is_stale": result["is_stale"]
        })
    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
