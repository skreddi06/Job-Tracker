/**
 * THE JOB SNIPER - V2.0 Sherlock Edition
 * Features:
 * 1. Ghost Job Fix: Context-Aware State Management
 * 2. Surgical Cleaning: DOM Cloning to remove H-1B pollution
 * 3. Sherlock Search: Triangulated API calls with Location
 */

const API_BASE = 'http://localhost:8000';
const STORAGE_KEY = 'job_sniper_v2'; // Bumped key to force fresh state

// ============== UTILS ==============

function log(msg, data = null) {
    console.log(`[JobSniper] ${msg}`, data || '');
}

function showStatus(text, type = 'normal') {
    const el = document.getElementById('status');
    if (el) {
        el.textContent = text;
        el.className = `status visible ${type}`;
        if (type !== 'error') {
            setTimeout(() => { el.className = 'status'; }, 4000);
        }
    }
}

// ============== STATE & PERSISTENCE ==============

function saveState() {
    const state = {
        company: getVal('company'),
        jobTitle: getVal('jobTitle'),
        jobUrl: getVal('jobUrl'),
        jobLocation: getVal('jobLocation'), // NEW
        managerEmail: getVal('managerEmail'),
        jobDescription: getVal('jobDescription'),
        timestamp: Date.now()
    };
    chrome.storage.local.set({ [STORAGE_KEY]: state });
}

async function loadState() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    chrome.storage.local.get([STORAGE_KEY], (result) => {
        const state = result[STORAGE_KEY];
        const currentUrl = tab.url;
        const savedUrl = state ? state.jobUrl : '';

        // STRICT CONTEXT CHECK
        if (state && savedUrl && currentUrl === savedUrl) {
            log('Restoring State (Same Job)');
            restoreState(state);
        } else {
            log('New Job Detected - SCRAPING FRESH');
            clearInputs();
            scrapeCurrentTab(tab.url);
        }
    });
}

function restoreState(state) {
    setVal('company', state.company);
    setVal('jobTitle', state.jobTitle);
    setVal('jobUrl', state.jobUrl);
    setVal('jobLocation', state.jobLocation);
    setVal('managerEmail', state.managerEmail);
    setVal('jobDescription', state.jobDescription);
}

function clearInputs() {
    const inputs = document.querySelectorAll('input, textarea');
    inputs.forEach(i => i.value = '');
}

function getVal(id) { return document.getElementById(id)?.value || ''; }
function setVal(id, val) {
    const el = document.getElementById(id);
    if (el && val) el.value = val;
}

function setupPersistence() {
    document.querySelectorAll('input, textarea').forEach(input => {
        input.addEventListener('input', saveState);
    });
}

// ============== SURGICAL SCRAPER ==============

async function scrapeCurrentTab(forceUrl = null) {
    showStatus('Analyzing page...', 'normal');

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab) return;

        const urlToUse = forceUrl || tab.url;
        document.getElementById('jobUrl').value = urlToUse;

        const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => {
                // --- SURGICAL CLEANER ---
                const getTitle = () => {
                    const h1 = document.querySelector('h1');
                    if (h1) {
                        // CLONE NODE to strip pollution safely
                        const clone = h1.cloneNode(true);
                        clone.querySelectorAll('span, div, script').forEach(el => el.remove());
                        return clone.innerText.trim();
                    }
                    const fallback = document.querySelector('.job-details-jobs-unified-top-card__job-title');
                    return fallback ? fallback.innerText.trim() : document.title;
                };

                const getCompany = () => {
                    const el = document.querySelector('.job-details-jobs-unified-top-card__company-name');
                    if (!el) return '';
                    let text = el.innerText.trim();
                    // Regex Cleaners as Backup
                    return text.replace(/did (not )?file H-1B.*/gi, '')
                        .replace(/H1b Info/gi, '')
                        .trim();
                };

                // ===== COMPANY SELECTORS (Priority Order) =====
                const companySelectors = [
                    // LinkedIn Collections / Easy Apply
                    '.job-details-jobs-unified-top-card__company-name a',
                    '.job-card-container__company-name',
                    '.artdeco-entity-lockup__subtitle',
                    // LinkedIn Single Job
                    '.job-details-jobs-unified-top-card__company-name',
                    '.jobs-unified-top-card__company-name',
                    '.topcard__org-name-link',
                    // Jobright
                    '[data-testid="company-name"]',
                    '.company-name',
                    'h2', // Jobright often puts company in h2 next to logo
                    // Indeed
                    '[data-testid="inlineHeader-companyName"]',
                    // Generic
                    '[itemprop="hiringOrganization"]',
                    '.company',
                    '.employer'
                ];

                let companyName = '';
                for (const selector of companySelectors) {
                    try {
                        const els = document.querySelectorAll(selector);
                        for (const el of els) {
                            // Must be visible and have text
                            if (el.offsetParent !== null && el.textContent.trim().length > 0) {
                                let raw = el.textContent.trim().split('\n')[0].trim();

                                // Cleaners
                                if (raw.toLowerCase().includes('notifications')) continue; // Skip badge counts
                                if (raw.includes('·')) raw = raw.split('·')[0].trim(); // Strip Jobright timestamps

                                // Skip if result is just a number
                                if (/^\d+$/.test(raw)) continue;

                                companyName = raw;
                                console.log('Job Sniper: Found company with:', selector, companyName);
                                break;
                            }
                        }
                        if (companyName) break;
                    } catch (e) { }
                }

                // Jobright Fallback: Look for text next to "at"
                if (!companyName && window.location.hostname.includes('jobright.ai')) {
                    const titleBlock = document.querySelector('h1')?.parentNode;
                    if (titleBlock) {
                        const text = titleBlock.innerText;
                        if (text.includes(' at ')) {
                            companyName = text.split(' at ')[1].trim();
                        }
                    }
                }

                const getLocation = () => {
                    const el = document.querySelector('.job-details-jobs-unified-top-card__workplace-type text') ||
                        document.querySelector('.job-details-jobs-unified-top-card__workplace-type');
                    // Often formatted like "Remote · San Francisco, CA"
                    if (!el) return '';
                    let text = el.innerText.trim();
                    // Extract just the city if possible, or keep full string
                    return text.replace(/·/g, '').trim();
                };

                const getDescription = () => {
                    const el = document.querySelector('.jobs-description__content') ||
                        document.querySelector('#job-details');
                    return el ? el.innerText.trim() : '';
                };

                return {
                    title: getTitle(),
                    company: companyName || getCompany(), // Use the more robustly found company, fallback to original getCompany
                    location: getLocation(),
                    description: getDescription()
                };
            }
        });

        if (results && results[0]?.result) {
            const data = results[0].result;

            // Deduplication Logic for "Name Name"
            if (data.company) {
                data.company = data.company.replace(/^(.+?)\s+\1$/i, '$1');
            }

            if (data.title) setVal('jobTitle', data.title);
            if (data.company) setVal('company', data.company);
            if (data.location) setVal('jobLocation', data.location);
            if (data.description) setVal('jobDescription', data.description);

            showStatus('✨ Data Extracted', 'success');
            saveState();
        }

    } catch (e) {
        log('Scrape Failed', e);
    }
}

// ============== SHERLOCK API ==============

async function trackJob() {
    const btn = document.getElementById('trackBtn');
    btn.innerText = '⏳ Saving...';

    try {
        const payload = {
            title: getVal('jobTitle'),
            company: getVal('company'),
            url: getVal('jobUrl'),
            job_description: getVal('jobDescription'),
            hiring_manager_email: getVal('managerEmail')
        };

        await fetch(`${API_BASE}/track`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        btn.innerText = '✅ Saved!';
        showStatus('Job Tracked', 'success');
        updateJobCount();
        setTimeout(() => btn.innerText = '✨ Track This Job', 2000);
    } catch (e) {
        btn.innerText = '❌ Error';
        showStatus('Save Failed', 'error');
    }
}

async function findManagers() {
    const box = document.getElementById('managerResults');
    const company = getVal('company');
    const location = getVal('jobLocation');
    const desc = getVal('jobDescription') || " ";

    if (!company) return showStatus('Enter Company', 'error');

    box.innerHTML = `🔎 Triangulating: Managers via ${location || 'HQ'}...`;

    try {
        const res = await fetch(`${API_BASE}/find_manager`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ company, job_description: desc, location })
        });

        const data = await res.json();
        const teamName = data.keywords[0] || "Engineering";

        box.innerHTML = '';
        if (data.managers.length) {
            const header = document.createElement('div');
            header.className = 'result-header';
            header.innerHTML = `Found <span style="color:#10b981">${data.managers.length}</span> matches for <strong>${teamName}</strong>`;
            box.appendChild(header);

            data.managers.forEach(m => {
                const div = document.createElement('div');
                div.className = 'result-item';
                div.innerHTML = `<strong>${m.name}</strong><br><small>${m.title}</small>`;
                div.onclick = () => {
                    const names = m.name.split(' ');
                    // Here we could auto-fill an email draft if we had that UI
                    showStatus(`Contacting ${names[0]}...`, 'success');
                    window.open(m.linkedin_url, '_blank');
                };
                box.appendChild(div);
            });
        } else {
            box.innerHTML = 'No direct matches found.';
        }
    } catch (e) {
        box.innerHTML = `Error: ${e.message}`;
    }
}

async function updateJobCount() {
    try {
        const res = await fetch(`${API_BASE}/jobs`);
        const jobs = await res.json();
        const el = document.getElementById('jobCount');
        if (el) el.innerText = jobs.length;
    } catch (e) { }
}

document.addEventListener('DOMContentLoaded', () => {
    setupPersistence();
    loadState();
    updateJobCount();

    // Main Track Button
    const trackBtn = document.getElementById('trackBtn');
    if(trackBtn) trackBtn.onclick = trackJob;

    // Manager Tool Button
    const findMgrBtn = document.getElementById('findManagerBtn');
    if(findMgrBtn) findMgrBtn.onclick = findManagers;

    // Accordion: Description & Details
    const detailsToggle = document.getElementById('detailsToggle');
    if (detailsToggle) {
        detailsToggle.onclick = () => {
            const content = document.getElementById('detailsContent');
            const chevron = document.getElementById('detailsChevron');
            content.classList.toggle('open');
            chevron.classList.toggle('rotate');
        };
    }

    // Accordion: Hunt Tools
    const managerToggle = document.getElementById('managerToggle');
    if (managerToggle) {
        managerToggle.onclick = () => {
            const content = document.getElementById('managerSection');
            const chevron = document.getElementById('managerChevron');
            content.classList.toggle('open');
            if(chevron) chevron.classList.toggle('rotate');
        };
    }
});
