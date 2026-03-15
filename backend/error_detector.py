def arithmetic_error(invoice):

    findings = []

    # dummy example

    if "total" in invoice["text"].lower():

        findings.append({
            "category": "arithmetic_error",
            "description": "Possible incorrect total",
            "reported_value": "unknown",
            "correct_value": "unknown"
        })

    return findings