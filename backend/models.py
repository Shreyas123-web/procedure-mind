from sqlalchemy import Column, Integer, String, Float, Boolean, ForeignKey, DateTime
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    current_stock = Column(Integer)
    threshold = Column(Integer)
    historical_price = Column(Float) # Used for negotiation

class Vendor(Base):
    __tablename__ = "vendors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String)

class ProcurementTask(Base):
    __tablename__ = "procurement_tasks"

    id = Column(Integer, primary_key=True, index=True)
    item_id = Column(Integer, ForeignKey("inventory_items.id"))
    status = Column(String, default="pending_quotes") # pending_quotes, negotiating, ready_for_approval, completed
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # After negotiation, these hold the winning details
    best_vendor_name = Column(String, nullable=True)
    best_price = Column(Float, nullable=True)
    delivery_time = Column(String, nullable=True)
    
    item = relationship("InventoryItem")
