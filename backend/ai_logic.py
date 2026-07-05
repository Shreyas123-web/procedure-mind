import json
import os
import re
from openai import OpenAI
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv()

# We will use the standard OPENAI_API_KEY from the environment
client = OpenAI(api_key=os.getenv("OPENAI_API_KEY", "dummy-key-for-now"))

class QuoteExtraction(BaseModel):
    vendor_name: str = Field(description="The name of the vendor providing the quote")
    price_per_unit: float = Field(description="The price per unit offered in the quote")
    delivery_time: str = Field(description="The estimated delivery time or shipping date")

def extract_quote_data(pdf_text: str) -> dict:
    """
    Phase 3: Extracts the vendor name, price, and delivery time from raw PDF text using OpenAI.
    """
    try:
        response = client.beta.chat.completions.parse(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": "You are a procurement assistant. Extract the requested data from the vendor quote text."},
                {"role": "user", "content": f"Extract the vendor name, unit price, and delivery time from this quote:\n\n{pdf_text}"}
            ],
            response_format=QuoteExtraction
        )
        return response.choices[0].message.parsed.model_dump()
    except Exception as e:
        print(f"Error during extraction: {e}")
        # Fallback for hackathon: extract price using regex if API key fails
        price = 500.0
        match = re.search(r'\$(\d+(\.\d+)?)', pdf_text)
        if match:
            price = float(match.group(1))
            
        return {
            "vendor_name": "Mock Vendor LLC",
            "price_per_unit": price,
            "delivery_time": "3 Days"
        }

def analyze_quote(extracted_data: dict, historical_price: float) -> dict:
    """
    Phase 4: The AI Negotiation Engine.
    Compares the current quote against historical pricing.
    """
    current_price = extracted_data["price_per_unit"]
    
    if current_price <= historical_price:
        return {
            "action": "accept",
            "reason": f"Price ${current_price} is equal to or below historical price of ${historical_price}.",
            "negotiation_email": None
        }
    else:
        # Generate pushback email
        email_draft = f"Hello {extracted_data['vendor_name']},\n\nThank you for the quote. We noticed the price increased to ${current_price} from our previous rate of ${historical_price}. If you can match your previous price, we will place the order immediately.\n\nBest,\nProcureMind AI"
        
        return {
            "action": "negotiate",
            "reason": f"Price ${current_price} exceeds historical price of ${historical_price}.",
            "negotiation_email": email_draft
        }
