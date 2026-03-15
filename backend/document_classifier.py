def classify_document(text):

    text = text.lower()

    if "invoice" in text:
        return "invoice"

    if "purchase order" in text:
        return "po"

    if "bank statement" in text:
        return "bank"

    if "expense report" in text:
        return "expense"

    return "unknown"