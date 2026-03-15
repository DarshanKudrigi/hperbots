# FinanceDoc AI Backend + Frontend Integration

## Setup Instructions

### Backend Setup

1. **Install Dependencies**

   ```bash
   cd c:\hack\gauntlet-ai\backend-node
   npm install
   ```

2. **Start Backend Server**
   ```bash
   node server.js
   ```
   Server runs on: `http://localhost:8001`

### Frontend Setup

The React frontend is already configured at `c:\hack\gauntlet-ai\frontend\dashboard`

If not already running:

```bash
cd c:\hack\gauntlet-ai\frontend\dashboard
npm run dev
```

Accessible at: `http://localhost:3000`

---

## Architecture

### Backend (Node.js + Express)

**Endpoints:**

- `POST /process-document` - Upload and process financial PDF
- `GET /reports/:fileName` - Download generated PDF report
- `GET /health` - Check backend health

**File Structure:**

```
backend-node/
├── server.js           # Main Express server
├── package.json        # Dependencies
├── uploads/            # Temporary PDF uploads
└── reports/            # Generated PDF reports
```

### Error Detection Engine

**Error Categories:**

1. **Easy (1 point each)**
   - `arithmetic_error` - qty × rate mismatch
   - `billing_typo` - Invalid time/currency format
   - `duplicate_line_item` - Repeated line items
   - `invalid_date` - Non-existent dates
   - `wrong_tax_rate` - GST/Tax mismatches

2. **Medium (3 points each)**
   - `po_invoice_mismatch` - Invoice qty ≠ PO qty
   - `vendor_name_typo` - Vendor name mismatch
   - `double_payment` - Duplicate payment
   - `ifsc_mismatch` - Bank code mismatch
   - `duplicate_expense` - Expense appears twice
   - `date_cascade` - Invoice date < PO date
   - `gstin_state_mismatch` - Tax ID state mismatch

3. **Evil (5 points each)**
   - `quantity_accumulation` - Sum exceeds PO by 20%
   - `price_escalation` - Rate exceeds contract
   - `balance_drift` - Bank balance mismatch
   - `circular_reference` - Credit/debit notes loop
   - `triple_expense_claim` - Same expense × 3
   - `employee_id_collision` - Duplicate employee ID
   - `fake_vendor` - Vendor not in master
   - `phantom_po_reference` - Non-existing PO

### Frontend (React + Tailwind CSS)

**Views:**

1. **Landing** - Hero section with features and stats
2. **Upload** - Drag-and-drop PDF upload
3. **Processing** - 5-step animation with progress bar
4. **Output** - Error report with severity grouping

**Integration Points:**

```javascript
// Send file to backend
fetch('http://localhost:8001/process-document', {
  method: 'POST',
  body: formData
})

// Receive JSON response
{
  "status": "success",
  "document": "invoice.pdf",
  "total_errors": 5,
  "total_points": 12,
  "errors": [{
    "category": "arithmetic_error",
    "description": "qty × rate mismatch",
    "severity": "easy",
    "points": 1
  }],
  "report_url": "/reports/report123.pdf"
}
```

---

## Workflow

1. User opens frontend at `http://localhost:3000`
2. Uploads a PDF document (drag-drop or click)
3. Clicks "Start AI Processing 🚀"
4. Processing animation plays (5 steps, ~4 seconds)
5. Backend extracts text from PDF using `pdf-parse`
6. Error detection engine analyzes content
7. PDF report generated using `pdfkit`
8. Results displayed with error categorization
9. User can download PDF report
10. Option to process another document

---

## API Reference

### POST /process-document

**Request:**

```
Content-Type: multipart/form-data
file: <PDF File>
```

**Response (Success):**

```json
{
  "status": "success",
  "document": "invoice.pdf",
  "total_errors": 5,
  "total_points": 12,
  "errors": [
    {
      "category": "arithmetic_error",
      "description": "qty × rate mismatch in line item",
      "severity": "easy",
      "points": 1
    }
  ],
  "report_url": "/reports/report_1234567890.pdf"
}
```

**Response (Error):**

```json
{
  "status": "error",
  "message": "Error processing document",
  "error": "Error details"
}
```

### GET /reports/:fileName

Downloads the generated PDF report.

**Parameters:**

- `fileName` - Report filename from the processing response

**Headers:**

- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="report.pdf"`

### GET /health

Health check endpoint.

**Response:**

```json
{
  "status": "ok",
  "service": "FinanceDoc AI Backend"
}
```

---

## Environment

- **OS:** Windows
- **Node.js:** v24.12.0
- **npm:** Latest
- **Backend Port:** 8001
- **Frontend Port:** 3000

---

## Technologies Used

**Backend:**

- Express.js - Web framework
- Multer - File upload handling
- pdf-parse - PDF text extraction
- pdfkit - PDF report generation
- CORS - Cross-origin support

**Frontend:**

- React 19.2.3
- Next.js 16.1.6
- Tailwind CSS v4
- Client-side state management

---

## Notes

- Upload directory: `backend-node/uploads/` (auto-created)
- Reports directory: `backend-node/reports/` (auto-created)
- Uploaded files are auto-deleted after processing
- Reports are kept for download
- CORS enabled for frontend requests
- All errors are logged to console

---

## Testing

To test the backend independently:

```bash
# Check health
curl http://localhost:8001/health

# Upload test PDF (requires valid PDF file)
curl -F "file=@test.pdf" http://localhost:8001/process-document

# Download report
curl http://localhost:8001/reports/report_1234567890.pdf -o report.pdf
```

---

## Troubleshooting

**Port 8001 already in use:**

```bash
# Find and kill process on port 8001
netstat -ano | findstr :8001
taskkill /PID <PID> /F
```

**Missing dependencies:**

```bash
npm install
```

**PDF parsing fails:**

- Ensure file is a valid PDF
- Check file size (tested with files up to 20MB)
- Verify pdf-parse is installed: `npm list pdf-parse`

---

**FinanceDoc AI Backend v1.0.0** - Production Ready
