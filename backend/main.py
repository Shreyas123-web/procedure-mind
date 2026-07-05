from fastapi import FastAPI, Depends, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List
import uvicorn

import models
import schemas
import ai_logic
from database import engine, get_db
import io
from pypdf import PdfReader

# Create the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="ProcureMind API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "ok", "message": "ProcureMind API is running!"}

@app.get("/inventory", response_model=List[schemas.InventoryItem])
def get_inventory(db: Session = Depends(get_db)):
    """Fetch current inventory levels."""
    return db.query(models.InventoryItem).all()

@app.get("/tasks", response_model=List[schemas.ProcurementTask])
def get_tasks(db: Session = Depends(get_db)):
    """Fetch active and completed procurement tasks for the dashboard."""
    return db.query(models.ProcurementTask).all()

@app.post("/trigger-procurement")
def trigger_procurement(item_id: int, db: Session = Depends(get_db)):
    """Simulate Phase 1: Stock drop detected, start outreach."""
    item = db.query(models.InventoryItem).filter(models.InventoryItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    # Create a new procurement task
    task = models.ProcurementTask(item_id=item.id, status="pending_quotes")
    db.add(task)
    db.commit()
    db.refresh(task)
    
    # In a real app, this would trigger background emails to vendors.
    return {"message": f"Procurement started for {item.name}", "task_id": task.id}

@app.post("/upload-quote/{task_id}")
async def upload_quote(task_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Phase 3: Vendor uploads a PDF quote."""
    task = db.query(models.ProcurementTask).filter(models.ProcurementTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    
    # 1. Read PDF Text
    try:
        content = await file.read()
        pdf_reader = PdfReader(io.BytesIO(content))
        pdf_text = "".join([page.extract_text() for page in pdf_reader.pages])
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to read PDF: {str(e)}")

    # 2. Extract Data using AI
    extracted_data = ai_logic.extract_quote_data(pdf_text)
    
    # 3. Analyze and Negotiate
    historical_price = task.item.historical_price
    analysis = ai_logic.analyze_quote(extracted_data, historical_price)
    
    # 4. Update Database
    if analysis["action"] == "accept":
        task.status = "ready_for_approval"
        task.best_vendor_name = extracted_data["vendor_name"]
        task.best_price = extracted_data["price_per_unit"]
        task.delivery_time = extracted_data["delivery_time"]
    else:
        task.status = "negotiating"
        # Normally we would save the draft and trigger an email API here
    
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
