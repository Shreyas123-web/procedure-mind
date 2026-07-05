from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class InventoryItemBase(BaseModel):
    name: str
    current_stock: int
    threshold: int
    historical_price: float

class InventoryItem(InventoryItemBase):
    id: int
    
    class Config:
        from_attributes = True

class ProcurementTaskBase(BaseModel):
    item_id: int
    status: str

class ProcurementTask(ProcurementTaskBase):
    id: int
    created_at: datetime
    best_vendor_name: Optional[str] = None
    best_price: Optional[float] = None
    delivery_time: Optional[str] = None
    item: InventoryItem
    
    class Config:
        from_attributes = True
