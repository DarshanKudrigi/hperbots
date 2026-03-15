from pdf_parser import extract_pdf
from document_classifier import classify_document
from invoice_extractor import extract_invoice
from error_detector import arithmetic_error

def run_pipeline(pdf_path):

    pages = extract_pdf(pdf_path)

    findings = []

    for page in pages:

        doc_type = classify_document(page["text"])

        if doc_type == "invoice":

            invoice = extract_invoice(page["text"])

            errors = arithmetic_error(invoice)

            for e in errors:

                findings.append({
                    "finding_id": f"F-{len(findings)+1}",
                    "category": e["category"],
                    "pages": [page["page"]],
                    "document_refs": [invoice["invoice_id"]],
                    "description": e["description"],
                    "reported_value": e["reported_value"],
                    "correct_value": e["correct_value"]
                })

    return findings