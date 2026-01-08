"""
Pydantic models for The Job Sniper API
"""
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class JobCreate(BaseModel):
    """Request model for creating a new job"""
    title: str
    company: str
    url: str
    job_description: Optional[str] = None
    hiring_manager_email: Optional[str] = None


class Job(BaseModel):
    """Full job model with metadata"""
    id: str
    title: str
    company: str
    url: str
    job_description: Optional[str] = None
    hiring_manager_email: Optional[str] = None
    status: str = "Applied"
    created_at: str
    updated_at: str


class JobUpdate(BaseModel):
    """Request model for updating a job"""
    status: Optional[str] = None
    notes: Optional[str] = None


class ManagerSearchRequest(BaseModel):
    """Request model for finding hiring managers"""
    company: str
    job_description: str
    location: Optional[str] = None


class ManagerResult(BaseModel):
    """A potential hiring manager from LinkedIn search"""
    name: str
    title: str
    linkedin_url: str


class ManagerSearchResponse(BaseModel):
    """Response with potential managers"""
    keywords: List[str]
    managers: List[ManagerResult]


class EmailVerifyRequest(BaseModel):
    """Request model for email permutation"""
    first_name: str
    last_name: str
    domain: str


class EmailPermutation(BaseModel):
    """A generated email permutation"""
    email: str
    format_name: str
    likelihood: str  # "High", "Medium", "Low"


class EmailVerifyResponse(BaseModel):
    """Response with email permutations"""
    permutations: List[EmailPermutation]


class DraftRequest(BaseModel):
    """Request model for creating Gmail draft"""
    job_id: str
    recipient_email: str
    manager_name: str


class DraftResponse(BaseModel):
    """Response after creating draft"""
    success: bool
    message: str
    draft_url: Optional[str] = None


class JobAnalysisRequest(BaseModel):
    """Request model for AI job analysis"""
    url: str
    raw_text: str


class JobAnalysisResponse(BaseModel):
    """Response model for AI job analysis"""
    title: str
    company: str
    summary: str
    seniority: Optional[str] = "Unknown"
    keywords: List[str] = []
    match_score: Optional[int] = 0
    salary_range: Optional[str] = None
