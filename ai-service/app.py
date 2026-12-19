
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List

from matcher import match_items


app = FastAPI(
    title="FindIt AI Service",
    description="AI-powered lost and found item matching",
    version="2.0.0"
)


app.add_middleware(
    CORSMiddleware,
    
allow_origins=[
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://10.183.56.56:5173",
    "https://findit-rosy-zeta.vercel.app",
],

    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


class LostItem(BaseModel):
    title: str = ""
    description: str = ""
    category: str = ""
    location: str = ""
    imageUrl: str = ""


class FoundItem(BaseModel):
    id: str
    title: str = ""
    description: str = ""
    category: str = ""
    location: str = ""
    imageUrl: str = ""


class MatchRequest(BaseModel):
    lost_item: LostItem
    found_items: List[FoundItem]


@app.get("/")
def home():
    return {
        "message": "FindIt AI Service is running"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "FindIt AI"
    }



@app.post("/match")
def find_matches(request: MatchRequest):

    if not request.lost_item.description.strip():
        raise HTTPException(
            status_code=400,
            detail="Lost item description cannot be empty"
        )

    if not request.found_items:
        return {"matches": []}

    try:
        lost_item = request.lost_item.model_dump()

        found_items = [
            item.model_dump()
            for item in request.found_items
        ]

        results = match_items(
            lost_item,
            found_items
        )

        return {
            "matches": results
        }

    except Exception as error:
        print(f"AI matching failed: {error}")

        raise HTTPException(
            status_code=500,
            detail="AI matching failed. Please try again."
        )
