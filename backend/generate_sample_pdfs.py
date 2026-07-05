import os
from fpdf import FPDF

def create_sample_pdf(filename, vendor, item, price, delivery):
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Arial", size=14, style='B')
    pdf.cell(200, 10, txt=f"OFFICIAL QUOTE: {vendor.upper()}", ln=True, align='C')
    pdf.cell(200, 10, txt="=========================================", ln=True, align='C')
    
    pdf.set_font("Arial", size=11)
    pdf.cell(200, 10, txt="Date: 2026-07-05", ln=True)
    pdf.cell(200, 10, txt="To: ProcureMind Enterprise", ln=True)
    pdf.cell(200, 10, txt="", ln=True)
    
    pdf.set_font("Arial", size=12)
    pdf.cell(200, 10, txt=f"Item Description: {item}", ln=True)
    pdf.cell(200, 10, txt=f"The price per unit we can offer is exactly ${price} USD.", ln=True)
    pdf.cell(200, 10, txt=f"Estimated delivery time: {delivery}.", ln=True)
    
    desktop_path = os.path.join(os.path.expanduser("~"), "Desktop")
    full_path = os.path.join(desktop_path, filename)
    
    pdf.output(full_path)
    print(f"Created: {full_path}")

if __name__ == "__main__":
    print("Generating sample PDFs on your Desktop for the hackathon demo...")
    create_sample_pdf(
        "Acme_Nets_Quote.pdf", 
        "Acme Fishing Co.", 
        "Bulk Nylon Fishing Nets", 
        "420.00", 
        "2 Days"
    )
    
    create_sample_pdf(
        "Global_Boxes_Quote.pdf", 
        "Global Packaging", 
        "Specialized Packaging Boxes", 
        "11.50", 
        "Next Week"
    )
    print("Done! Check your desktop for the files.")
