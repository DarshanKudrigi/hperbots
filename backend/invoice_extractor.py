import re

def extract_invoice(text):

    invoice_id = None

    match = re.search(r"INV-\d{4}-\d+", text)

    if match:
        invoice_id = match.group()

    return {
        "invoice_id": invoice_id,
        "text": text
    }