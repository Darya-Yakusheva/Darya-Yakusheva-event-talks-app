// Global State variables
let releaseNotes = [];
let filteredNotes = [];
let currentFilter = 'all';
let currentSort = 'desc'; // 'desc' = Newest first, 'asc' = Oldest first
let currentTweetNote = null;

// DOM Elements
const elements = {
    btnRefresh: document.getElementById('btn-refresh'),
    refreshIcon: document.getElementById('refresh-icon'),
    statusText: document.getElementById('status-text'),
    pulseIndicator: document.querySelector('.pulse-indicator'),
    
    statTotal: document.getElementById('stat-total'),
    statFeatures: document.getElementById('stat-features'),
    statChanges: document.getElementById('stat-changes'),
    statDeprecations: document.getElementById('stat-deprecations'),
    statIssues: document.getElementById('stat-issues'),
    
    searchInput: document.getElementById('search-input'),
    btnClearSearch: document.getElementById('btn-clear-search'),
    filterPillsContainer: document.getElementById('filter-pills'),
    sortDesc: document.getElementById('sort-desc'),
    sortAsc: document.getElementById('sort-asc'),
    
    skeletonLoader: document.getElementById('skeleton-loader'),
    notesContent: document.getElementById('notes-content'),
    emptyState: document.getElementById('empty-state'),
    btnResetFilters: document.getElementById('btn-reset-filters'),
    
    // Tweet Modal Elements
    tweetModal: document.getElementById('tweet-modal'),
    modalTypeBadge: document.getElementById('modal-type-badge'),
    modalDateText: document.getElementById('modal-date-text'),
    modalUpdateSnippet: document.getElementById('modal-update-snippet'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    btnCloseModal: document.getElementById('btn-close-modal'),
    btnCopyTweet: document.getElementById('btn-copy-tweet'),
    btnShareTweet: document.getElementById('btn-share-tweet'),
    
    // Composer options checkboxes
    optIncludeDate: document.getElementById('opt-include-date'),
    optIncludeType: document.getElementById('opt-include-type'),
    optIncludeLink: document.getElementById('opt-include-link'),
    optIncludeHashtag: document.getElementById('opt-include-hashtag'),
    
    // Character Progress Ring
    charProgressCircle: document.getElementById('char-progress-circle'),
    charCountText: document.getElementById('char-count-text'),
    
    // Toast Container
    toastContainer: document.getElementById('toast-container')
};

// Circle Constants
const CIRCLE_RADIUS = 14;
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

/* ==========================================================================
   INITIALIZATION & API CALLS
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    setupProgressRing();
    fetchNotes(false);
});

// Setup SVG Progress Ring attributes
function setupProgressRing() {
    elements.charProgressCircle.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE} ${CIRCLE_CIRCUMFERENCE}`;
    elements.charProgressCircle.style.strokeDashoffset = CIRCLE_CIRCUMFERENCE;
}

function setupEventListeners() {
    // Refresh feed
    elements.btnRefresh.addEventListener('click', () => fetchNotes(true));
    
    // Search input
    elements.searchInput.addEventListener('input', () => {
        toggleClearSearchButton();
        filterAndRender();
    });
    elements.btnClearSearch.addEventListener('click', () => {
        elements.searchInput.value = '';
        toggleClearSearchButton();
        filterAndRender();
        elements.searchInput.focus();
    });
    
    // Filter pills
    elements.filterPillsContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.pill');
        if (!pill) return;
        
        // Update active class
        document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        
        currentFilter = pill.dataset.type;
        filterAndRender();
    });
    
    // Sort toggles
    elements.sortDesc.addEventListener('click', () => {
        elements.sortDesc.classList.add('active');
        elements.sortAsc.classList.remove('active');
        currentSort = 'desc';
        filterAndRender();
    });
    elements.sortAsc.addEventListener('click', () => {
        elements.sortAsc.classList.add('active');
        elements.sortDesc.classList.remove('active');
        currentSort = 'asc';
        filterAndRender();
    });
    
    // Reset Filters Button in empty state
    elements.btnResetFilters.addEventListener('click', resetAllFilters);
    
    // Tweet modal close
    elements.btnCloseModal.addEventListener('click', closeTweetModal);
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) closeTweetModal();
    });
    
    // Composer checkbox adjustments trigger text regeneration
    [elements.optIncludeDate, elements.optIncludeType, elements.optIncludeLink, elements.optIncludeHashtag].forEach(checkbox => {
        checkbox.addEventListener('change', generateAndPopulateTweet);
    });
    
    // Tweet textarea custom input editing
    elements.tweetTextarea.addEventListener('input', updateCharCounter);
    
    // Modal actions
    elements.btnCopyTweet.addEventListener('click', copyTweetText);
    elements.btnShareTweet.addEventListener('click', shareOnTwitter);
}

// Show/Hide search clear button
function toggleClearSearchButton() {
    if (elements.searchInput.value.length > 0) {
        elements.btnClearSearch.style.display = 'block';
    } else {
        elements.btnClearSearch.style.display = 'none';
    }
}

// Reset filters to defaults
function resetAllFilters() {
    elements.searchInput.value = '';
    toggleClearSearchButton();
    currentFilter = 'all';
    
    // Reset pill styles
    document.querySelectorAll('.pill').forEach(p => {
        if (p.dataset.type === 'all') p.classList.add('active');
        else p.classList.remove('active');
    });
    
    filterAndRender();
}

// Fetch notes from Flask API
async function fetchNotes(forceRefresh = false) {
    showLoadingState();
    
    const url = `/api/notes${forceRefresh ? '?refresh=true' : ''}`;
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        
        const data = await response.json();
        if (data.status === 'success') {
            releaseNotes = data.notes;
            
            // Format Last Updated Text
            updateCacheStatus(data.last_fetched, data.is_stale);
            updateStatsCounters();
            updateSidebarBadges();
            
            // Filter and render
            filterAndRender();
            
            if (forceRefresh) {
                showToast("Feed refreshed successfully!", "success");
            }
            
            // Check for deep link in hash
            handleDeepLink();
        } else {
            throw new Error(data.message || "Failed to load release notes.");
        }
    } catch (error) {
        console.error("Error fetching release notes:", error);
        showToast(`Error: ${error.message}`, "error");
        hideLoadingState();
    }
}

/* ==========================================================================
   UI STATE MANAGERS
   ========================================================================== */

function showLoadingState() {
    elements.notesContent.classList.add('hidden');
    elements.emptyState.classList.add('hidden');
    elements.skeletonLoader.classList.remove('hidden');
    
    elements.refreshIcon.classList.add('spin');
    elements.btnRefresh.disabled = true;
    
    elements.pulseIndicator.className = "pulse-indicator loading";
    elements.statusText.textContent = "Fetching release notes...";
}

function hideLoadingState() {
    elements.skeletonLoader.classList.add('hidden');
    elements.refreshIcon.classList.remove('spin');
    elements.btnRefresh.disabled = false;
}

function updateCacheStatus(timestamp, isStale) {
    const dateObj = new Date(timestamp * 1000);
    const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    if (isStale) {
        elements.pulseIndicator.className = "pulse-indicator stale";
        elements.statusText.textContent = `Using cached notes (${timeStr})`;
    } else {
        elements.pulseIndicator.className = "pulse-indicator";
        elements.statusText.textContent = `Last fetched: ${timeStr}`;
    }
}

function updateStatsCounters() {
    elements.statTotal.textContent = releaseNotes.length;
    
    const countType = (type) => releaseNotes.filter(n => n.type.toLowerCase() === type).length;
    
    elements.statFeatures.textContent = countType('feature');
    elements.statDeprecations.textContent = countType('deprecation');
    elements.statIssues.textContent = countType('issue');
    
    // Everything else (Changed, Announcement, General, etc.)
    const specialCount = countType('feature') + countType('deprecation') + countType('issue');
    elements.statChanges.textContent = releaseNotes.length - specialCount;
}

function updateSidebarBadges() {
    const counts = {
        all: releaseNotes.length,
        feature: 0,
        announcement: 0,
        changed: 0,
        deprecation: 0,
        issue: 0,
        general: 0
    };
    
    releaseNotes.forEach(note => {
        const type = note.type.toLowerCase();
        if (counts.hasOwnProperty(type)) {
            counts[type]++;
        } else {
            counts.general++;
        }
    });
    
    Object.keys(counts).forEach(key => {
        const badge = document.getElementById(`badge-${key}`);
        if (badge) badge.textContent = counts[key];
    });
}

/* ==========================================================================
   FILTER & RENDER ENGINE
   ========================================================================== */

function filterAndRender() {
    hideLoadingState();
    
    const searchQuery = elements.searchInput.value.toLowerCase().trim();
    
    // 1. Filter by category pill
    filteredNotes = releaseNotes.filter(note => {
        if (currentFilter === 'all') return true;
        
        const type = note.type.toLowerCase();
        if (currentFilter === 'general') {
            // General filter catches everything that doesn't fit standard categories
            return !['feature', 'announcement', 'changed', 'deprecation', 'issue'].includes(type);
        }
        return type === currentFilter;
    });
    
    // 2. Filter by search query
    if (searchQuery) {
        filteredNotes = filteredNotes.filter(note => {
            return note.date.toLowerCase().includes(searchQuery) ||
                   note.type.toLowerCase().includes(searchQuery) ||
                   note.content_text.toLowerCase().includes(searchQuery);
        });
    }
    
    // 3. Sort Notes
    // Group notes by date
    const grouped = {};
    filteredNotes.forEach(note => {
        if (!grouped[note.date]) {
            grouped[note.date] = {
                date: note.date,
                timestamp: new Date(note.updated_iso || note.date).getTime(),
                notes: []
            };
        }
        grouped[note.date].notes.push(note);
    });
    
    const sortedGroups = Object.values(grouped).sort((a, b) => {
        return currentSort === 'desc' ? b.timestamp - a.timestamp : a.timestamp - b.timestamp;
    });
    
    // Render
    elements.notesContent.innerHTML = '';
    
    if (sortedGroups.length === 0) {
        elements.notesContent.classList.add('hidden');
        elements.emptyState.classList.remove('hidden');
    } else {
        elements.emptyState.classList.add('hidden');
        elements.notesContent.classList.remove('hidden');
        
        sortedGroups.forEach(group => {
            const dateGroupEl = document.createElement('div');
            dateGroupEl.className = 'timeline-date-group';
            
            dateGroupEl.innerHTML = `
                <div class="timeline-date-header">
                    <span class="timeline-dot"></span>
                    <h3>${group.date}</h3>
                </div>
                <div class="timeline-cards"></div>
            `;
            
            const cardsContainer = dateGroupEl.querySelector('.timeline-cards');
            
            group.notes.forEach(note => {
                const card = createNoteCard(note);
                cardsContainer.appendChild(card);
            });
            
            elements.notesContent.appendChild(dateGroupEl);
        });
    }
}

function createNoteCard(note) {
    const card = document.createElement('article');
    card.className = `note-card ${note.type.toLowerCase()}`;
    card.id = note.id;
    
    const displayType = note.type.charAt(0).toUpperCase() + note.type.slice(1);
    
    card.innerHTML = `
        <div class="card-header">
            <div class="card-tags">
                <span class="type-tag ${note.type.toLowerCase()}">${displayType}</span>
            </div>
            <span class="card-date">${note.date}</span>
        </div>
        <div class="card-body">
            ${note.content_html}
        </div>
        <div class="card-footer">
            <div class="card-actions">
                <button class="btn-card-action btn-copy-link" data-id="${note.id}" title="Copy Link to this Note">
                    <!-- Link Icon SVG -->
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
                        <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
                    </svg>
                </button>
                <a href="${note.link}" target="_blank" class="btn-card-action" title="View Source Release Notes">
                    <!-- External Link Icon SVG -->
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                        <polyline points="15 3 21 3 21 9"></polyline>
                        <line x1="10" y1="14" x2="21" y2="3"></line>
                    </svg>
                </a>
                <button class="btn btn-tweet btn-tweet-trigger" data-id="${note.id}">
                    <svg viewBox="0 0 24 24" class="x-logo-btn">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" fill="currentColor"/>
                    </svg>
                    <span>Tweet</span>
                </button>
            </div>
        </div>
    `;
    
    // Add event listener to copy link button
    card.querySelector('.btn-copy-link').addEventListener('click', (e) => {
        e.stopPropagation();
        copyDirectLink(note.id);
    });
    
    // Add event listener to Tweet trigger
    card.querySelector('.btn-tweet-trigger').addEventListener('click', () => {
        openTweetModal(note);
    });
    
    return card;
}

// Copy URL link to clipboard
function copyDirectLink(noteId) {
    const url = `${window.location.origin}${window.location.pathname}#${noteId}`;
    navigator.clipboard.writeText(url)
        .then(() => {
            showToast("Direct link copied to clipboard!", "success");
            // Set URL hash silently
            window.history.replaceState(null, null, `#${noteId}`);
            // Briefly highlight card
            const card = document.getElementById(noteId);
            if (card) {
                card.classList.add('highlight-pulse');
                setTimeout(() => card.classList.remove('highlight-pulse'), 2500);
            }
        })
        .catch(err => {
            console.error("Could not copy text: ", err);
            showToast("Failed to copy link.", "error");
        });
}

// Auto scroll and highlight deep links
function handleDeepLink() {
    const hash = window.location.hash;
    if (hash) {
        const targetId = hash.substring(1);
        setTimeout(() => {
            const element = document.getElementById(targetId);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                element.classList.add('highlight-pulse');
                setTimeout(() => element.classList.remove('highlight-pulse'), 3000);
            }
        }, 300);
    }
}

// React to hash change
window.addEventListener('hashchange', handleDeepLink);

/* ==========================================================================
   TWEET MODAL & COMPOSER
   ========================================================================== */

function openTweetModal(note) {
    currentTweetNote = note;
    
    // Set preview details
    elements.modalTypeBadge.textContent = note.type;
    elements.modalTypeBadge.className = `preview-type-badge ${note.type.toLowerCase()}`;
    elements.modalDateText.textContent = note.date;
    elements.modalUpdateSnippet.textContent = note.content_text;
    
    // Reset options
    elements.optIncludeDate.checked = true;
    elements.optIncludeType.checked = true;
    elements.optIncludeLink.checked = true;
    elements.optIncludeHashtag.checked = true;
    
    // Generate tweet text
    generateAndPopulateTweet();
    
    // Show modal
    elements.tweetModal.classList.remove('hidden');
    document.body.style.overflow = 'hidden'; // Lock background scroll
}

function closeTweetModal() {
    elements.tweetModal.classList.add('hidden');
    document.body.style.overflow = ''; // Unlock scroll
    currentTweetNote = null;
}

function generateAndPopulateTweet() {
    if (!currentTweetNote) return;
    
    let noteText = currentTweetNote.content_text || "";
    
    // Build templates pieces
    let prefix = "";
    if (elements.optIncludeType.checked) {
        prefix += `[${currentTweetNote.type.toUpperCase()}] `;
    }
    if (elements.optIncludeDate.checked) {
        prefix += `${currentTweetNote.date}: `;
    }
    
    let suffixes = "";
    if (elements.optIncludeHashtag.checked) {
        suffixes += " #BigQuery #GCP";
    }
    if (elements.optIncludeLink.checked) {
        suffixes += ` ${currentTweetNote.link}`;
    }
    
    // Truncate note text if we exceed Twitter 280-char limit
    const totalFixedLength = prefix.length + suffixes.length;
    const maxNoteTextLength = 280 - totalFixedLength;
    
    let finalNoteText = noteText;
    if (noteText.length > maxNoteTextLength) {
        // Leave room for "..."
        finalNoteText = noteText.substring(0, maxNoteTextLength - 3) + "...";
    }
    
    const draftText = `${prefix}${finalNoteText}${suffixes}`;
    
    elements.tweetTextarea.value = draftText;
    updateCharCounter();
}

function updateCharCounter() {
    const text = elements.tweetTextarea.value;
    const count = text.length;
    const limit = 280;
    const remaining = limit - count;
    
    elements.charCountText.textContent = remaining;
    
    // Calculate Circular Progress Offset
    const percent = Math.min(count / limit, 1);
    const strokeDashoffset = CIRCLE_CIRCUMFERENCE - (percent * CIRCLE_CIRCUMFERENCE);
    elements.charProgressCircle.style.strokeDashoffset = strokeDashoffset;
    
    // Progress Ring Colors & Warning text states
    if (count > limit) {
        elements.charProgressCircle.setAttribute('stroke', '#ef4444');
        elements.charCountText.className = 'char-count danger';
        elements.btnShareTweet.disabled = true;
    } else if (count >= 240) {
        elements.charProgressCircle.setAttribute('stroke', '#f59e0b');
        elements.charCountText.className = 'char-count warning';
        elements.btnShareTweet.disabled = false;
    } else {
        elements.charProgressCircle.setAttribute('stroke', '#10b981');
        elements.charCountText.className = 'char-count';
        elements.btnShareTweet.disabled = count === 0;
    }
}

function copyTweetText() {
    const text = elements.tweetTextarea.value;
    navigator.clipboard.writeText(text)
        .then(() => {
            showToast("Tweet copied to clipboard!", "success");
        })
        .catch(err => {
            console.error("Could not copy text: ", err);
            showToast("Failed to copy tweet text.", "error");
        });
}

function shareOnTwitter() {
    const text = elements.tweetTextarea.value;
    if (text.length > 280) {
        showToast("Tweet exceeds the 280 character limit!", "error");
        return;
    }
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank');
}

/* ==========================================================================
   TOAST COMPONENT
   ========================================================================== */

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconSvg = '';
    if (type === 'success') {
        iconSvg = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
        `;
    } else if (type === 'error') {
        iconSvg = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
        `;
    } else {
        iconSvg = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-icon">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="12" y1="16" x2="12" y2="12"></line>
                <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
        `;
    }
    
    toast.innerHTML = `
        ${iconSvg}
        <span class="toast-message">${message}</span>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    // Fade out and remove
    setTimeout(() => {
        toast.classList.add('toast-fade-out');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 3500);
}
