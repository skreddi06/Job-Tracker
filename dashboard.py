import streamlit as st
import requests
import pandas as pd
from datetime import datetime

# --- CONFIGURATION ---
API_URL = "http://localhost:8000"
st.set_page_config(
    page_title="Job Sniper Red", 
    page_icon="🎯", 
    layout="wide"
)

# --- CUSTOM RED/WHITE THEME ---
st.markdown("""
<style>
    /* Global Font */
    html, body, [class*="css"] {
        font-family: 'Helvetica Neue', sans-serif;
    }
    
    /* Headers */
    h1, h2, h3 {
        color: #D32F2F !important; /* Red 700 */
    }
    
    /* Metrics */
    div[data-testid="stMetricValue"] {
        color: #B71C1C !important;
    }
    
    /* Buttons */
    button[kind="primary"] {
        background-color: #D32F2F !important;
        border: none;
    }
    
    /* Table Header Background */
    .table-header {
        background-color: #FFEBEE; /* Red 50 */
        padding: 10px;
        border-radius: 8px;
        font-weight: bold;
        color: #B71C1C;
    }
    
    /* Status Pills */
    .status-applied { color: #1976D2; font-weight: 600; }
    .status-interviewing { color: #F57C00; font-weight: 600; }
    .status-offer { color: #388E3C; font-weight: 600; }
    .status-rejected { color: #D32F2F; font-weight: 600; }
    
</style>
""", unsafe_allow_html=True)

# --- BACKEND FUNCTIONS ---
def get_jobs():
    try:
        res = requests.get(f"{API_URL}/jobs")
        if res.status_code == 200:
            return res.json()
    except:
        st.error("🔌 Backend Offline.")
    return []

def update_status(job_id, new_status):
    try:
        requests.patch(f"{API_URL}/jobs/{job_id}", json={"status": new_status})
        st.toast(f"Status updated to {new_status}!", icon="✅")
    except:
        st.error("Update failed")

def delete_job(job_id):
    try:
        requests.delete(f"{API_URL}/jobs/{job_id}")
        st.rerun()
    except:
        st.error("Delete failed")

# --- MAIN APP ---
st.title("🎯 Job Sniper Command")

jobs = get_jobs()
if not jobs:
    st.info("No jobs tracked yet.")
else:
    # Metrics
    st.markdown("### 📊 Pipeline Stats")
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Total Jobs", len(jobs))
    c2.metric("Active", len([j for j in jobs if j['status'] not in ['Rejected', 'Ghosted']]))
    c3.metric("Interviewing", len([j for j in jobs if j['status'] == 'Interviewing']))
    c4.metric("Offers", len([j for j in jobs if j['status'] == 'Offer']))
    
    st.divider()
    
    # Table Header
    st.markdown('<div class="table-header"></div>', unsafe_allow_html=True)
    h1, h2, h3, h4, h5 = st.columns([2, 2, 2, 2, 1])
    h1.markdown("🔴 **COMPANY**")
    h2.markdown("🔴 **ROLE**")
    h3.markdown("🔴 **LOCATION**")
    h4.markdown("🔴 **STATUS (TOGGLE)**") # Explicit Toggle Column
    h5.markdown("🔴 **ACTION**")
    st.divider()

    # Table Rows
    OPTIONS = ["Applied", "Recruiter Screen", "Interviewing", "Offer", "Rejected", "Ghosted", "Drafted"]

    for job in jobs:
        with st.container():
            c1, c2, c3, c4, c5 = st.columns([2, 2, 2, 2, 1])
            
            # 1. Company
            c1.markdown(f"**{job.get('company')}**")
            
            # 2. Role
            c2.markdown(f"[{job.get('title')}]({job.get('url')})")
            
            # 3. Location
            c3.text(job.get('location', 'Remote'))
            
            # 4. Interactive Status Toggle
            current_status = job.get('status', 'Applied')
            # Fallback if status isn't in options
            if current_status not in OPTIONS:
                OPTIONS.append(current_status)
                
            new_status = c4.selectbox(
                "Status", 
                OPTIONS, 
                index=OPTIONS.index(current_status), 
                key=f"status_{job['id']}", 
                label_visibility="collapsed"
            )
            
            # The selectbox callback above is tricky with args. 
            # Better Streamlit Pattern for immediate update:
            if new_status != current_status:
                update_status(job['id'], new_status)
                # We intentionally don't rerun immediately to avoid jarring UI, 
                # but might need to if user wants immediate confirmation.
                # Toast handles the feedback.

            # 5. Delete Action
            if c5.button("🗑️", key=f"del_{job['id']}"):
                delete_job(job['id'])
                
            st.divider()
