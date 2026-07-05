from database import SessionLocal, engine
import models

# Create tables
models.Base.metadata.create_all(bind=engine)

def seed_db():
    db = SessionLocal()
    
    # Check if we already have data
    if db.query(models.InventoryItem).first():
        print("Database already seeded.")
        return
        
    print("Seeding database with mock data...")
    
    items = [
        models.InventoryItem(name="Bulk Nylon Fishing Nets", current_stock=50, threshold=100, historical_price=475.0),
        models.InventoryItem(name="Specialized Packaging Boxes", current_stock=25, threshold=50, historical_price=12.5),
        models.InventoryItem(name="Industrial Steel Hooks", current_stock=500, threshold=200, historical_price=2.1)
    ]
    
    db.add_all(items)
    db.commit()
    print("Seeding complete!")

if __name__ == "__main__":
    seed_db()
