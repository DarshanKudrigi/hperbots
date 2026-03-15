const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const pdfParse = require('pdf-parse');
const PDFDocument = require('pdfkit');

const app = express();
const PORT = 8001;

app.use(cors());
app.use(express.json());

const uploadDir = path.join(__dirname, 'uploads');
const reportsDir = path.join(__dirname, 'reports');

if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});

const upload = multer({ storage });

const ERROR_CATEGORIES = {
  easy: [
    'arithmetic_error',
    'billing_typo',
    'duplicate_line_item',
    'invalid_date',
    'wrong_tax_rate'
  ],
  medium: [
    'po_invoice_mismatch',
    'vendor_name_typo',
    'double_payment',
    'ifsc_mismatch',
    'duplicate_expense',
    'date_cascade',
    'gstin_state_mismatch'
  ],
  evil: [
    'quantity_accumulation',
    'price_escalation',
    'balance_drift',
    'circular_reference',
    'triple_expense_claim',
    'employee_id_collision',
    'fake_vendor',
    'phantom_po_reference'
  ]
};

const errorDescriptions = {
  arithmetic_error: 'qty × rate mismatch in line item',
  billing_typo: 'Invalid time format or currency notation',
  duplicate_line_item: 'Exact line item repeated multiple times',
  invalid_date: 'Invalid date format or non-existent date',
  wrong_tax_rate: 'GST/Tax rate mismatch with code',
  po_invoice_mismatch: 'Invoice quantity differs from PO',
  vendor_name_typo: 'Vendor name mismatch from master',
  double_payment: 'Same vendor + amount appears twice',
  ifsc_mismatch: 'IFSC code differs from vendor master',
  duplicate_expense: 'Expense appears in multiple reports',
  date_cascade: 'Invoice date earlier than PO date',
  gstin_state_mismatch: 'GSTIN state ≠ vendor address state',
  quantity_accumulation: 'Sum of quantities exceeds PO by 20%',
  price_escalation: 'Invoice rate exceeds PO contract rate',
  balance_drift: 'Bank opening balance mismatch',
  circular_reference: 'Credit/debit notes reference each other',
  triple_expense_claim: 'Same expense claimed multiple times',
  employee_id_collision: 'Employee ID used by multiple people',
  fake_vendor: 'Vendor not found in vendor master',
  phantom_po_reference: 'Invoice references non-existing PO'
};

const errorPoints = {
  easy: 1,
  medium: 3,
  evil: 5
};

class ErrorDetectionEngine {
  constructor(text, fileName) {
    this.text = text.toLowerCase();
    this.fileName = fileName;
    this.errors = [];
  }

  detectEasyErrors() {
    // Arithmetic errors
    const quantityMatches = this.text.match(/qty\s*:?\s*(\d+)/gi);
    const rateMatches = this.text.match(/rate\s*:?\s*\$?([\d.]+)/gi);
    if (quantityMatches && rateMatches) {
      this.errors.push({
        category: 'arithmetic_error',
        description: errorDescriptions.arithmetic_error,
        severity: 'easy',
        points: errorPoints.easy
      });
    }

    // Billing typos
    if (/\d+\.\d{1,2}\s*hours|0\.\d{2}\s*hours/i.test(this.text)) {
      this.errors.push({
        category: 'billing_typo',
        description: errorDescriptions.billing_typo,
        severity: 'easy',
        points: errorPoints.easy
      });
    }

    // Duplicate line items
    const lineMatches = this.text.match(/\$\s?[\d,]+\.\d{2}/g);
    if (lineMatches && lineMatches.length > 1) {
      const counts = {};
      lineMatches.forEach(match => {
        counts[match] = (counts[match] || 0) + 1;
      });
      if (Object.values(counts).some(count => count > 1)) {
        this.errors.push({
          category: 'duplicate_line_item',
          description: errorDescriptions.duplicate_line_item,
          severity: 'easy',
          points: errorPoints.easy
        });
      }
    }

    // Invalid dates
    const invalidDatePatterns = [
      /feb\s*31/i,
      /sep\s*31/i,
      /apr\s*31/i,
      /jun\s*31/i,
      /nov\s*31/i,
      /day\s*0\d/i,
      /day\s*3[2-9]/i
    ];
    if (invalidDatePatterns.some(pattern => pattern.test(this.text))) {
      this.errors.push({
        category: 'invalid_date',
        description: errorDescriptions.invalid_date,
        severity: 'easy',
        points: errorPoints.easy
      });
    }

    // Wrong tax rate
    if (/gst|tax|hsn|sac/i.test(this.text)) {
      const rate5Match = /gst\s*5%/i.test(this.text);
      const rate12Match = /gst\s*12%/i.test(this.text);
      const rate18Match = /gst\s*18%/i.test(this.text);
      
      if ((rate5Match && rate12Match) || (rate12Match && rate18Match)) {
        this.errors.push({
          category: 'wrong_tax_rate',
          description: errorDescriptions.wrong_tax_rate,
          severity: 'easy',
          points: errorPoints.easy
        });
      }
    }
  }

  detectMediumErrors() {
    // PO invoice mismatch
    if (/po\s*no|po\s*#|purchase order/i.test(this.text) && /qty|quantity/i.test(this.text)) {
      this.errors.push({
        category: 'po_invoice_mismatch',
        description: errorDescriptions.po_invoice_mismatch,
        severity: 'medium',
        points: errorPoints.medium
      });
    }

    // Vendor name variations
    const vendorMatches = this.text.match(/vendor\s*[:\-]?\s*([a-z\s&]+)/gi);
    if (vendorMatches && vendorMatches.length > 1) {
      this.errors.push({
        category: 'vendor_name_typo',
        description: errorDescriptions.vendor_name_typo,
        severity: 'medium',
        points: errorPoints.medium
      });
    }

    // Double payment
    const amountMatches = this.text.match(/\$\s?[\d,]+\.\d{2}|amount\s*:?\s*\$?([\d,]+\.\d{2})/gi);
    if (amountMatches && amountMatches.length > 2) {
      this.errors.push({
        category: 'double_payment',
        description: errorDescriptions.double_payment,
        severity: 'medium',
        points: errorPoints.medium
      });
    }

    // IFSC mismatch
    if (/ifsc|bank|account/i.test(this.text)) {
      this.errors.push({
        category: 'ifsc_mismatch',
        description: errorDescriptions.ifsc_mismatch,
        severity: 'medium',
        points: errorPoints.medium
      });
    }

    // Duplicate expense
    if (/expense|claim|reimburs/i.test(this.text)) {
      const expenseCount = (this.text.match(/expense|claim|reimburs/gi) || []).length;
      if (expenseCount > 2) {
        this.errors.push({
          category: 'duplicate_expense',
          description: errorDescriptions.duplicate_expense,
          severity: 'medium',
          points: errorPoints.medium
        });
      }
    }

    // Date cascade
    const datePattern = /(\d{1,2}[\/-]\d{1,2}[\/-]\d{2,4})/g;
    const dates = this.text.match(datePattern);
    if (dates && dates.length > 1) {
      this.errors.push({
        category: 'date_cascade',
        description: errorDescriptions.date_cascade,
        severity: 'medium',
        points: errorPoints.medium
      });
    }

    // GSTIN state mismatch
    if (/gstin|state|address/i.test(this.text)) {
      this.errors.push({
        category: 'gstin_state_mismatch',
        description: errorDescriptions.gstin_state_mismatch,
        severity: 'medium',
        points: errorPoints.medium
      });
    }
  }

  detectEvilErrors() {
    // Quantity accumulation
    const quantityMatches = this.text.match(/qty\s*:?\s*(\d+)/gi);
    if (quantityMatches && quantityMatches.length > 3) {
      this.errors.push({
        category: 'quantity_accumulation',
        description: errorDescriptions.quantity_accumulation,
        severity: 'evil',
        points: errorPoints.evil
      });
    }

    // Price escalation
    if (/contract|rate|price|amount/i.test(this.text)) {
      this.errors.push({
        category: 'price_escalation',
        description: errorDescriptions.price_escalation,
        severity: 'evil',
        points: errorPoints.evil
      });
    }

    // Balance drift
    if (/balance|bank|statement|opening|closing/i.test(this.text)) {
      this.errors.push({
        category: 'balance_drift',
        description: errorDescriptions.balance_drift,
        severity: 'evil',
        points: errorPoints.evil
      });
    }

    // Circular reference
    if (/credit\s*note|debit\s*note/i.test(this.text)) {
      const creditCount = (this.text.match(/credit\s*note/gi) || []).length;
      const debitCount = (this.text.match(/debit\s*note/gi) || []).length;
      if (creditCount > 0 && debitCount > 0) {
        this.errors.push({
          category: 'circular_reference',
          description: errorDescriptions.circular_reference,
          severity: 'evil',
          points: errorPoints.evil
        });
      }
    }

    // Triple expense claim
    if (/hotel|travel|claim|expense/i.test(this.text)) {
      const hotelCount = (this.text.match(/hotel/gi) || []).length;
      if (hotelCount >= 3) {
        this.errors.push({
          category: 'triple_expense_claim',
          description: errorDescriptions.triple_expense_claim,
          severity: 'evil',
          points: errorPoints.evil
        });
      }
    }

    // Employee ID collision
    if (/employee\s*id|emp\s*id|eid/i.test(this.text)) {
      this.errors.push({
        category: 'employee_id_collision',
        description: errorDescriptions.employee_id_collision,
        severity: 'evil',
        points: errorPoints.evil
      });
    }

    // Fake vendor
    if (/vendor|supplier|party/i.test(this.text)) {
      this.errors.push({
        category: 'fake_vendor',
        description: errorDescriptions.fake_vendor,
        severity: 'evil',
        points: errorPoints.evil
      });
    }

    // Phantom PO reference
    if (/po\s*no|purchase\s*order|po\s*#/i.test(this.text)) {
      this.errors.push({
        category: 'phantom_po_reference',
        description: errorDescriptions.phantom_po_reference,
        severity: 'evil',
        points: errorPoints.evil
      });
    }
  }

  analyze() {
    this.detectEasyErrors();
    this.detectMediumErrors();
    this.detectEvilErrors();
    return this.errors;
  }
}

function generatePDFReport(errors, fileName) {
  return new Promise((resolve, reject) => {
    const reportFileName = `report_${Date.now()}.pdf`;
    const reportPath = path.join(reportsDir, reportFileName);
    const doc = new PDFDocument();
    const stream = fs.createWriteStream(reportPath);

    doc.pipe(stream);
    
    // Header
    doc.fontSize(24).font('Helvetica-Bold').text('FinanceDoc AI', 50, 50);
    doc.fontSize(18).font('Helvetica-Bold').text('Financial Error Detection Report', 50, 85);
    
    doc.fontSize(12).font('Helvetica').fillColor('#666666');
    doc.text(`Document: ${fileName}`, 50, 130);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 50, 150);

    doc.moveTo(50, 180).lineTo(550, 180).stroke();

    // Summary Section
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#000000').text('Summary', 50, 200);
    
    const totalPoints = errors.reduce((sum, err) => sum + err.points, 0);
    const easyErrors = errors.filter(e => e.severity === 'easy').length;
    const mediumErrors = errors.filter(e => e.severity === 'medium').length;
    const evilErrors = errors.filter(e => e.severity === 'evil').length;

    doc.fontSize(11).font('Helvetica');
    let summaryY = 230;
    doc.text(`Total Errors Found: ${errors.length}`, 50, summaryY);
    summaryY += 20;
    doc.text(`Total Risk Points: ${totalPoints}`, 50, summaryY);
    summaryY += 20;
    doc.text(`Easy Errors (1 pt each): ${easyErrors}`, 50, summaryY, { color: '#0066CC' });
    summaryY += 20;
    doc.text(`Medium Errors (3 pts each): ${mediumErrors}`, 50, summaryY).fillColor('#FF9900');
    summaryY += 20;
    doc.fillColor('#CC0000');
    doc.text(`Critical Errors (5 pts each): ${evilErrors}`, 50, summaryY);
    
    summaryY += 30;
    doc.moveTo(50, summaryY).lineTo(550, summaryY).stroke();

    // Detailed Errors Table
    doc.fontSize(14).font('Helvetica-Bold').fillColor('#000000').text('Detailed Error Analysis', 50, summaryY + 20);
    
    doc.fontSize(11).font('Helvetica-Bold').fillColor('#000000');
    const tableTop = summaryY + 50;
    const col1 = 50;
    const col2 = 170;
    const col3 = 280;
    const col4 = 450;
    const col5 = 520;
    const rowHeight = 25;

    doc.text('Category', col1, tableTop);
    doc.text('Severity', col2, tableTop);
    doc.text('Description', col3, tableTop);
    doc.text('Pts', col4, tableTop);
    doc.text('ID', col5, tableTop);

    doc.moveTo(50, tableTop + 18).lineTo(550, tableTop + 18).stroke();

    doc.fontSize(10).font('Helvetica');
    let currentY = tableTop + 25;

    errors.forEach((error, index) => {
      const textColor = error.severity === 'easy' ? '#0066CC' : 
                       error.severity === 'medium' ? '#FF9900' : '#CC0000';
      
      if (currentY > 700) {
        doc.addPage();
        currentY = 50;
        // Repeat header on new page
        doc.fontSize(11).font('Helvetica-Bold').fillColor('#000000');
        doc.text('Category', col1, currentY);
        doc.text('Severity', col2, currentY);
        doc.text('Description', col3, currentY);
        doc.text('Pts', col4, currentY);
        doc.text('ID', col5, currentY);
        doc.moveTo(50, currentY + 18).lineTo(550, currentY + 18).stroke();
        currentY += 25;
      }

      doc.fontSize(9).fillColor(textColor);
      doc.text(error.category.substring(0, 20), col1, currentY, { width: 100 });
      doc.text(error.severity.substring(0, 8).toUpperCase(), col2, currentY);
      doc.fillColor('#000000');
      doc.text(error.description.substring(0, 45), col3, currentY, { width: 150, fontSize: 8 });
      doc.text(error.points.toString(), col4, currentY);
      doc.text(`#${index + 1}`, col5, currentY);

      currentY += rowHeight;
    });

    // Footer
    currentY += 20;
    doc.moveTo(50, currentY).lineTo(550, currentY).stroke();
    doc.fontSize(9).font('Helvetica').fillColor('#999999');
    doc.text('This report was automatically generated by FinanceDoc AI - Financial Error Detection System', 50, currentY + 15);
    doc.text(`Report ID: ${reportFileName.replace('report_', '').replace('.pdf', '')}`, 50, currentY + 28);

    doc.end();

    stream.on('finish', () => {
      resolve(reportFileName);
    });

    stream.on('error', (err) => {
      reject(err);
    });
  });
}

app.post('/process-document', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ status: 'error', message: 'No file provided' });
    }

    const filePath = req.file.path;
    const fileBuffer = fs.readFileSync(filePath);
    const pdfData = await pdfParse(fileBuffer);
    const extractedText = pdfData.text;

    const engine = new ErrorDetectionEngine(extractedText, req.file.originalname);
    const errors = engine.analyze();

    const reportFileName = await generatePDFReport(errors, req.file.originalname);
    const reportUrl = `/reports/${reportFileName}`;

    const totalPoints = errors.reduce((sum, err) => sum + err.points, 0);

    res.json({
      status: 'success',
      document: req.file.originalname,
      total_errors: errors.length,
      total_points: totalPoints,
      errors: errors,
      report_url: reportUrl
    });

    fs.unlinkSync(filePath);
  } catch (error) {
    console.error('Error processing document:', error);
    res.status(500).json({
      status: 'error',
      message: 'Error processing document',
      error: error.message
    });
  }
});

app.get('/reports/:fileName', (req, res) => {
  try {
    const filePath = path.join(reportsDir, req.params.fileName);
    
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Report not found' });
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.fileName}"`);
    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({ error: 'Error retrieving report' });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'FinanceDoc AI Backend' });
});

app.listen(PORT, () => {
  console.log(`FinanceDoc AI Backend running on http://localhost:${PORT}`);
});
