from fastapi import FastAPI, Depends, UploadFile, File, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import uvicorn
import io
import json
import datetime
import asyncio
import time
from collections import deque
from pypdf import PdfReader

import models
import schemas
import ai_logic
from database import engine, get_db
import database

# --- Global In-Memory Logger for Hackathon Demo ---
system_logs = deque(maxlen=50)

def add_log(module: str, message: str):
    timestamp = datetime.datetime.now().strftime("%H:%M:%S")
    log_entry = {"time": timestamp, "module": module, "message": message}
    system_logs.appendleft(log_entry)
    print(f"[{module}] {message}")

# Add initial boot log
add_log("SYSTEM", "ProcureMind AI Backend initialized and listening on port 8000.")
# --------------------------------------------------

# Create the database tables
models.Base.metadata.create_all(bind=database.engine)

app = FastAPI(title="ProcureMind AI Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "*"
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "ok", "message": "ProcureMind API is running!"}

@app.get("/inventory", response_model=List[schemas.InventoryItem])
def get_inventory(db: Session = Depends(database.get_db)):
    """Fetch current inventory levels."""
    return db.query(models.InventoryItem).all()

@app.get("/tasks", response_model=List[schemas.ProcurementTask])
def get_tasks(db: Session = Depends(database.get_db)):
    """Fetch active and completed procurement tasks for the dashboard."""
    return db.query(models.ProcurementTask).all()

@app.get("/logs")
def get_logs():
    return list(system_logs)

def simulate_vendor_response(task_id: int):
    """Background task to simulate a vendor replying with a PDF quote."""
    # Simulate network delay for vendor response
    time.sleep(4)
    
    add_log("VENDOR_PORTAL", f"Inbound email received from 'Acme Corp' for Task #{task_id} with PDF attachment.")
    add_log("SYSTEM", f"Reading PDF binary into memory...")
    
    # Read our local sample quote to simulate the attachment
    try:
        with open("quote.pdf", "rb") as f:
            pdf_bytes = f.read()
        pdf_reader = PdfReader(io.BytesIO(pdf_bytes))
        text = "".join([page.extract_text() for page in pdf_reader.pages])
    except Exception as e:
        add_log("SYSTEM_ERROR", f"Failed to read dummy PDF: {str(e)}")
        return

    add_log("AI_ENGINE", "Initiating OCR and Text Extraction on raw PDF data...")

    # Create a fresh database session for the background task
    db = database.SessionLocal()
    try:
        task = db.query(models.ProcurementTask).filter(models.ProcurementTask.id == task_id).first()
        if not task:
            return
            
        historical_price = task.item.historical_price
        
        # 1. Extract data from the raw text
        extracted_data = ai_logic.extract_quote_data(text)
        add_log("AI_LOGIC", f"Extracted Data -> Vendor: '{extracted_data['vendor_name']}', Price: ${extracted_data['price_per_unit']}")
        
        # 2. Analyze the quote against historical price
        result = ai_logic.analyze_quote(extracted_data, historical_price)
        
        task.extracted_data = json.dumps(extracted_data)
        
        if result.get("action") == "accept":
            add_log("AI_NEGOTIATOR", f"Price ${extracted_data['price_per_unit']} is below historical average (${historical_price}). ACCEPTING DEAL.")
            task.status = "ready_for_approval"
            task.best_vendor_name = extracted_data["vendor_name"]
            task.best_price = extracted_data["price_per_unit"]
            task.delivery_time = extracted_data.get("delivery_time")
            add_log("DATABASE", f"Task #{task_id} updated to 'Needs Human Approval'.")
        else:
            add_log("AI_NEGOTIATOR", f"Price ${extracted_data['price_per_unit']} is ABOVE historical average (${historical_price}). NEGOTIATING...")
            task.status = "negotiating"
            
        db.commit()
    finally:
        db.close()

@app.post("/trigger-procurement")
def trigger_procurement(item_id: int, background_tasks: BackgroundTasks, db: Session = Depends(database.get_db)):
    """Simulate Phase 1: Stock drop detected, start outreach."""
    item = db.query(models.InventoryItem).filter(models.InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    add_log("SYSTEM", f"Low stock detected for '{item.name}'. Triggering AI Procurement.")
    
    # Create a new procurement task
    task = models.ProcurementTask(item_id=item.id, status="pending_quotes")
    db.add(task)
    db.commit()
    db.refresh(task)
    
    add_log("DATABASE", f"Created ProcurementTask ID #{task.id}. Status: 'Awaiting Vendors'")
    add_log("EMAIL_BOT", f"Dispatched automated RFQ emails to 3 approved vendors for {item.name}.")
    
    # Spawn the background task to simulate the autonomous workflow!
    background_tasks.add_task(simulate_vendor_response, task.id)
    
    return {"message": f"Procurement started for {item.name}", "task_id": task.id}

@app.post("/upload-quote/{task_id}")
async def upload_quote(task_id: int, file: UploadFile = File(...), db: Session = Depends(database.get_db)):
    """Phase 3: Vendor uploads a PDF quote."""
    task = db.query(models.ProcurementTask).filter(models.ProcurementTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    add_log("API", f"Received vendor PDF quote '{file.filename}' for Task #{task_id}")
    
    # 1. Read PDF Text
    add_log("SYSTEM", f"Reading PDF binary into memory...")
    try:
        pdf_bytes = await file.read()
        pdf_reader = PdfReader(io.BytesIO(pdf_bytes))
        text = "".join([page.extract_text() for page in pdf_reader.pages])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read PDF: {str(e)}")

    add_log("AI_ENGINE", "Initiating OCR and Text Extraction on raw PDF data...")

    # 2. Extract Data and Analyze using AI
    historical_price = task.item.historical_price
    result = ai_logic.analyze_quote(text, historical_price)
    
    add_log("AI_LOGIC", f"Extracted Data -> Vendor: '{result['vendor_name']}', Price: ${result['price_per_unit']}")
    
    # 3. Save the extracted data
    task.extracted_data = json.dumps(result)
    
    # 4. Update status based on negotiation decision
    if result.get("decision") == "accept":
        add_log("AI_NEGOTIATOR", f"Price ${result['price_per_unit']} is below historical average (${historical_price}). ACCEPTING DEAL.")
        task.status = "ready_for_approval"
        task.best_vendor_name = result["vendor_name"]
        task.best_price = result["price_per_unit"]
        task.delivery_time = result.get("delivery_time")
        add_log("DATABASE", f"Task #{task_id} updated to 'Needs Human Approval'.")
    else:
        add_log("AI_NEGOTIATOR", f"Price ${result['price_per_unit']} is ABOVE historical average (${historical_price}). NEGOTIATING...")
        task.status = "negotiating"
    
    db.commit()
    db.refresh(task)
    
    return {
        "message": f"Quote processed for task {task_id}.",
        "extracted_data": extracted_data,
        "analysis": analysis,
        "task_status": task.status
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
