"""
XinruiHub Backend Server
========================
Lightweight FastAPI backend:
- /api/login  : authenticate (institution + student_name)
- /api/chat   : proxy chat completions to upstream (CloseAI / OpenRouter)

Deploy on Ubuntu ECS (8.136.126.183 / aimergent.cn)

Run:
  pip install fastapi uvicorn httpx
  python server.py
"""

import hashlib
import hmac
import json
import time
import os
from pathlib import Path
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request, HTTPException, Header
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

# ============ Config ============

SECRET_KEY = os.environ.get("XINRUI_SECRET", "xinruihub-secret-change-me-in-production")

CLOSEAI_API_KEY = os.environ.get("CLOSEAI_API_KEY", "")
CLOSEAI_BASE_URL = "https://api.openai-proxy.org/v1"

OPENROUTER_API_KEY = os.environ.get("OPENROUTER_API_KEY", "")
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"

DB_PATH = Path(__file__).parent / "db"
USERS_FILE = DB_PATH / "users.json"

# ============ Database (JSON file) ============

def _ensure_db():
    DB_PATH.mkdir(exist_ok=True)
    if not USERS_FILE.exists():
        sample = {
            "institutions": {
                "demo_school": {
                    "name": "Demo School",
                    "students": [
                        {"name": "Alice", "active": True},
                        {"name": "Bob", "active": True}
                    ]
                }
            }
        }
        USERS_FILE.write_text(json.dumps(sample, indent=2, ensure_ascii=False), encoding="utf-8")

def load_users() -> dict:
    _ensure_db()
    return json.loads(USERS_FILE.read_text(encoding="utf-8"))

def save_users(data: dict):
    _ensure_db()
    USERS_FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")

def verify_student(institution: str, student_name: str) -> bool:
    db = load_users()
    inst_key = institution.lower().strip()
    for key, inst in db.get("institutions", {}).items():
        if key == inst_key or inst.get("name", "").lower() == inst_key:
            for s in inst.get("students", []):
                if s["name"].lower() == student_name.lower().strip() and s.get("active", True):
                    return True
    return False

# ============ Token ============

def create_token(institution: str, student_name: str) -> str:
    payload = f"{institution}|{student_name}|{int(time.time())}"
    sig = hmac.new(SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()[:16]
    return f"{payload}|{sig}"

def verify_token(token: str) -> dict | None:
    parts = token.split("|")
    if len(parts) != 4:
        return None
    institution, student_name, ts_str, sig = parts
    expected_payload = f"{institution}|{student_name}|{ts_str}"
    expected_sig = hmac.new(SECRET_KEY.encode(), expected_payload.encode(), hashlib.sha256).hexdigest()[:16]
    if not hmac.compare_digest(sig, expected_sig):
        return None
    ts = int(ts_str)
    if time.time() - ts > 30 * 86400:
        return None
    return {"institution": institution, "student_name": student_name}

# ============ App ============

@asynccontextmanager
async def lifespan(app: FastAPI):
    _ensure_db()
    yield

app = FastAPI(title="XinruiHub Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ Routes ============

class LoginRequest(BaseModel):
    institution: str
    student_name: str

@app.post("/api/login")
async def api_login(req: LoginRequest):
    if not verify_student(req.institution, req.student_name):
        raise HTTPException(status_code=401, detail="Invalid institution or student name")
    token = create_token(req.institution, req.student_name)
    return {"token": token, "institution": req.institution, "student_name": req.student_name}

class ChatRequest(BaseModel):
    model: str
    messages: list
    stream: bool = True
    provider: str = "closeai"

@app.post("/api/chat")
async def api_chat(req: ChatRequest, authorization: str = Header(None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid authorization")

    token = authorization[7:]
    user = verify_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    if req.provider == "openrouter":
        upstream_url = f"{OPENROUTER_BASE_URL}/chat/completions"
        upstream_key = OPENROUTER_API_KEY
        extra_headers = {
            "HTTP-Referer": "https://aimergent.cn",
            "X-Title": "XinruiHub",
        }
    else:
        upstream_url = f"{CLOSEAI_BASE_URL}/chat/completions"
        upstream_key = CLOSEAI_API_KEY
        extra_headers = {}

    if not upstream_key:
        raise HTTPException(status_code=500, detail=f"Server API key not configured for provider: {req.provider}")

    body = {
        "model": req.model,
        "messages": req.messages,
        "stream": req.stream,
    }

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {upstream_key}",
        **extra_headers,
    }

    if req.stream:
        async def stream_proxy():
            async with httpx.AsyncClient(timeout=120.0) as client:
                async with client.stream("POST", upstream_url, json=body, headers=headers) as resp:
                    if resp.status_code != 200:
                        error_body = await resp.aread()
                        yield f"data: {json.dumps({'error': error_body.decode()})}\n\n"
                        return
                    async for chunk in resp.aiter_bytes():
                        yield chunk

        return StreamingResponse(stream_proxy(), media_type="text/event-stream")
    else:
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(upstream_url, json=body, headers=headers)
            if resp.status_code != 200:
                raise HTTPException(status_code=resp.status_code, detail=resp.text)
            return resp.json()

# ============ Admin helpers ============

@app.get("/api/admin/users")
async def list_users(authorization: str = Header(None)):
    if authorization != f"Bearer {SECRET_KEY}":
        raise HTTPException(status_code=403, detail="Admin access only")
    return load_users()

class AddStudentRequest(BaseModel):
    institution_key: str
    institution_name: str
    student_name: str

@app.post("/api/admin/add-student")
async def add_student(req: AddStudentRequest, authorization: str = Header(None)):
    if authorization != f"Bearer {SECRET_KEY}":
        raise HTTPException(status_code=403, detail="Admin access only")

    db = load_users()
    key = req.institution_key.lower().strip()
    if key not in db["institutions"]:
        db["institutions"][key] = {"name": req.institution_name, "students": []}

    students = db["institutions"][key]["students"]
    for s in students:
        if s["name"].lower() == req.student_name.lower().strip():
            return {"message": "Student already exists"}

    students.append({"name": req.student_name, "active": True})
    save_users(db)
    return {"message": f"Added {req.student_name} to {req.institution_name}"}

class BatchAddRequest(BaseModel):
    institution_key: str
    institution_name: str
    student_names: list[str]

@app.post("/api/admin/batch-add")
async def batch_add_students(req: BatchAddRequest, authorization: str = Header(None)):
    if authorization != f"Bearer {SECRET_KEY}":
        raise HTTPException(status_code=403, detail="Admin access only")

    db = load_users()
    key = req.institution_key.lower().strip()
    if key not in db["institutions"]:
        db["institutions"][key] = {"name": req.institution_name, "students": []}

    existing = {s["name"].lower() for s in db["institutions"][key]["students"]}
    added = []
    for name in req.student_names:
        if name.lower().strip() not in existing:
            db["institutions"][key]["students"].append({"name": name.strip(), "active": True})
            added.append(name.strip())

    save_users(db)
    return {"message": f"Added {len(added)} students", "added": added}

# ============ Health ============

@app.get("/api/health")
async def health():
    return {"status": "ok", "time": int(time.time())}

# ============ Run ============

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
