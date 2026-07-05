import os
import time
import requests
from fpdf import FPDF

API_URL = "http://localhost:8000"

def generate_fake_quote_pdf(vendor_name, item_name, price, delivery, filename="quote.pdf"):
    """Generates a messy, fake PDF invoice to test the AI's extraction capabilities."""
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Arial", size=12)
    
    # Add some messy header text to try and confuse standard parsers
    pdf.cell(200, 10, txt=f"INVOICE / QUOTE - {vendor_name.upper()}", ln=True, align='C')
    pdf.cell(200, 10, txt="=========================================", ln=True, align='C')
    
    pdf.set_font("Arial", size=10)
    pdf.cell(200, 10, txt="Date: 2026-07-05   |   Quote Ref: #99482X", ln=True)
    pdf.cell(200, 10, txt="To: ProcureMind Enterprise", ln=True)
    pdf.cell(200, 10, txt="", ln=True)
    
    pdf.set_font("Arial", size=12)
    pdf.cell(200, 10, txt=f"We are pleased to offer the following quote for: {item_name}", ln=True)
    pdf.cell(200, 10, txt=f"Our final offer price per unit is exactly ${price} USD.", ln=True)
    pdf.cell(200, 10, txt=f"Estimated shipping and delivery time: {delivery}.", ln=True)
    pdf.cell(200, 10, txt="", ln=True)
    pdf.cell(200, 10, txt="Terms: Net 30. Please reply to this email to accept.", ln=True)
    
    pdf.output(filename)
    return filename

def simulate_vendor_reply():
    print("Fetching active procurement tasks from AI Backend...")
    try:
        response = requests.get(f"{API_URL}/tasks")
        tasks = response.json()
    except Exception as e:
        print(f"Failed to connect to backend: {e}")
        return

    pending_tasks = [t for t in tasks if t['status'] == 'pending_quotes']
    
    if not pending_tasks:
        print("No tasks are 'Awaiting Vendors'. Please click 'Simulate AI Trigger' on the dashboard first!")
        return

    task = pending_tasks[0]
    item_name = task['item']['name']
    historical_price = task['item']['historical_price']
    
    print(f"\nFound pending task for: {item_name}")
    print(f"Historical Price is: ${historical_price}")
    
    # We will simulate a vendor offering a price that is slightly CHEAPER so the AI accepts it.
    fake_price = round(historical_price * 0.95, 2)
    vendor_name = "Global Supply Co."
    
    print(f"\n[Vendor Bot] Generating fake PDF quote from {vendor_name} for ${fake_price}...")
    pdf_filename = generate_fake_quote_pdf(
        vendor_name=vendor_name,
        item_name=item_name,
        price=fake_price,
        delivery="Next Tuesday"
    )
    
    print(f"[Vendor Bot] Uploading {pdf_filename} to the AI Backend (Phase 3)...")
    
    with open(pdf_filename, 'rb') as f:
        files = {'file': (pdf_filename, f, 'application/pdf')}
        upload_res = requests.post(f"{API_URL}/upload-quote/{task['id']}", files=files)
        
    print("\n--- AI Backend Response ---")
    print(upload_res.json())
    print("---------------------------\n")
    
    print("Demo Complete! Check your React Dashboard—the task should now say 'Needs Approval'!")

if __name__ == "__main__":
    simulate_vendor_reply()
