// app.js
(function () {
  const $ = (sel) => document.querySelector(sel);

  const runBtn = $(".btn-run");
  const textarea = $("textarea");
  const tableBody = $(".table-body");

  // Ensure two export buttons exist; if not, replace legacy EXPORT
  let exportCsvBtn = $(".btn-export-csv");
  let exportPdfBtn = $(".btn-export-pdf");
  const legacyExportBtn = $(".btn-export");

  if (!exportCsvBtn || !exportPdfBtn) {
    if (legacyExportBtn && legacyExportBtn.parentElement) {
      const parent = legacyExportBtn.parentElement;

      exportCsvBtn = document.createElement("button");
      exportCsvBtn.className = "btn-export-csv btn-export";
      exportCsvBtn.textContent = "EXPORT CSV";

      exportPdfBtn = document.createElement("button");
      exportPdfBtn.className = "btn-export-pdf btn-export";
      exportPdfBtn.textContent = "EXPORT PDF";

      parent.insertBefore(exportCsvBtn, legacyExportBtn);
      parent.insertBefore(exportPdfBtn, legacyExportBtn);
      legacyExportBtn.remove();
    }
  }

  let lastTokens = [];

  function clearTable() {
    tableBody.innerHTML = "";
  }

  function addRow({ line, lexeme, token }) {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.borderBottom = "1px solid rgba(0,0,0,0.08)";
    row.style.padding = "6px 0";

    const c1 = document.createElement("div");
    c1.style.width = "50px";
    c1.style.textAlign = "center";
    c1.textContent = String(line);

    const c2 = document.createElement("div");
    c2.style.flex = "1";
    c2.style.textAlign = "left";
    c2.style.padding = "0 10px";
    c2.style.whiteSpace = "pre-wrap";
    c2.style.wordBreak = "break-word";
    c2.textContent = lexeme;

    const c3 = document.createElement("div");
    c3.style.flex = "1";
    c3.style.textAlign = "center";
    c3.textContent = token;

    row.appendChild(c1);
    row.appendChild(c2);
    row.appendChild(c3);
    tableBody.appendChild(row);
  }

  function renderTokens(tokenList) {
    clearTable();
    tokenList.forEach(addRow);
  }

  function toCSV(tokenList) {
    const escapeCSV = (v) => {
      const s = String(v ?? "");
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    const header = ["LN", "Lexeme", "Token"].map(escapeCSV).join(",");
    const rows = tokenList.map(t =>
      [t.line, t.lexeme, t.token].map(escapeCSV).join(",")
    );
    return [header, ...rows].join("\n");
  }

  // New PDF Function
  // app.js
(function () {
  const $ = (sel) => document.querySelector(sel);

  const runBtn = $(".btn-run");
  const textarea = $("textarea");
  const tableBody = $(".table-body");

  // Ensure two export buttons exist; if not, replace legacy EXPORT
  let exportCsvBtn = $(".btn-export-csv");
  let exportPdfBtn = $(".btn-export-pdf");
  const legacyExportBtn = $(".btn-export");

  if (!exportCsvBtn || !exportPdfBtn) {
    if (legacyExportBtn && legacyExportBtn.parentElement) {
      const parent = legacyExportBtn.parentElement;

      exportCsvBtn = document.createElement("button");
      exportCsvBtn.className = "btn-export-csv btn-export";
      exportCsvBtn.textContent = "EXPORT CSV";

      exportPdfBtn = document.createElement("button");
      exportPdfBtn.className = "btn-export-pdf btn-export";
      exportPdfBtn.textContent = "EXPORT PDF";

      parent.insertBefore(exportCsvBtn, legacyExportBtn);
      parent.insertBefore(exportPdfBtn, legacyExportBtn);
      legacyExportBtn.remove();
    }
  }

  let lastTokens = [];

  function clearTable() {
    tableBody.innerHTML = "";
  }

  function addRow({ line, lexeme, token }) {
    const row = document.createElement("div");
    row.style.display = "flex";
    row.style.borderBottom = "1px solid rgba(0,0,0,0.08)";
    row.style.padding = "6px 0";

    const c1 = document.createElement("div");
    c1.style.width = "50px";
    c1.style.textAlign = "center";
    c1.textContent = String(line);

    const c2 = document.createElement("div");
    c2.style.flex = "1";
    c2.style.textAlign = "left";
    c2.style.padding = "0 10px";
    c2.style.whiteSpace = "pre-wrap";
    c2.style.wordBreak = "break-word";
    c2.textContent = lexeme;

    const c3 = document.createElement("div");
    c3.style.flex = "1";
    c3.style.textAlign = "center";
    c3.textContent = token;

    row.appendChild(c1);
    row.appendChild(c2);
    row.appendChild(c3);
    tableBody.appendChild(row);
  }

  function renderTokens(tokenList) {
    clearTable();
    tokenList.forEach(addRow);
  }

  function toCSV(tokenList) {
    const escapeCSV = (v) => {
      const s = String(v ?? "");
      if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };

    const header = ["LN", "Lexeme", "Token"].map(escapeCSV).join(",");
    const rows = tokenList.map(t =>
      [t.line, t.lexeme, t.token].map(escapeCSV).join(",")
    );
    return [header, ...rows].join("\n");
  }

  // New PDF Function
  // ============================================
  //  FINAL PDF: GRID LINES (Table Borders)
  // ============================================
  function generatePDF(tokens) {
    if (!window.jspdf) {
        alert("jsPDF library not found. Check index.html");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // --- 1. Header Branding ---
    doc.setFillColor(255, 201, 60); // Yellow
    doc.rect(0, 0, 210, 25, 'F');

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(255, 255, 255);
    doc.text("MercuryScript Lexical Analysis", 105, 16, { align: "center" });

    // --- 2. Grid Configuration ---
    const startY = 35;
    let y = startY;
    const margin = 14;     // Left edge of table
    const tableWidth = 182; // Total width
    const rightEdge = margin + tableWidth;
    const bottomLimit = 270;
    
    // Vertical Divider Positions (X coordinates)
    const lineX_1 = 38;    // Line between LN and LEXEME
    const lineX_2 = 158;   // Line between LEXEME and TOKEN
    
    // Text Centers for alignment
    const centerLN = (margin + lineX_1) / 2;
    const leftLex = lineX_1 + 2; 
    const centerTok = (lineX_2 + rightEdge) / 2;

    // Helper: Draw Header Row
    const printHeader = () => {
        doc.setFontSize(10);
        doc.setTextColor(0, 0, 0);
        doc.setFont("helvetica", "bold");
        doc.setDrawColor(0, 0, 0); // Black borders
        doc.setLineWidth(0.1);

        const hHeight = 8;
        
        // Background
        doc.setFillColor(230, 230, 230); // Gray
        doc.rect(margin, y, tableWidth, hHeight, 'FD'); // Fill + Draw Border
        
        // Vertical Dividers for Header
        doc.line(lineX_1, y, lineX_1, y + hHeight);
        doc.line(lineX_2, y, lineX_2, y + hHeight);
        
        // Text
        // Center vertically in header (y + 5)
        doc.text("LN", centerLN, y + 5, { align: "center" });
        doc.text("LEXEME", leftLex + 2, y + 5, { align: "left" });
        doc.text("TOKEN", centerTok, y + 5, { align: "center" });
        
        y += hHeight;
    };

    printHeader();

    // --- 3. Data Rows ---
    doc.setFont("helvetica", "normal");
    
    tokens.forEach((t) => {
      const ln = String(t.line);
      const lex = String(t.lexeme);
      const tok = String(t.token);

      // Wrap Lexeme Text (Width is roughly 118mm)
      const lexLines = doc.splitTextToSize(lex, 115); 
      
      // Calculate Dynamic Row Height
      // 7mm base + extra space for wrapped lines
      const rowHeight = Math.max(7, lexLines.length * 5 + 2);

      // Check Page Break
      if (y + rowHeight > bottomLimit) {
        doc.addPage();
        y = 20;
        printHeader();
      }

      // DRAW THE GRID
      doc.setDrawColor(180, 180, 180); // Dark Gray Lines
      
      // 1. Outer Box for this row
      doc.rect(margin, y, tableWidth, rowHeight); 
      
      // 2. Vertical Line: After LN
      doc.line(lineX_1, y, lineX_1, y + rowHeight);
      
      // 3. Vertical Line: After Lexeme
      doc.line(lineX_2, y, lineX_2, y + rowHeight);

      // PRINT TEXT
      // Center Y position for text
      const textY = y + 5; 

      doc.text(ln, centerLN, textY, { align: "center" });
      doc.text(lexLines, leftLex + 2, textY);
      doc.text(tok, centerTok, textY, { align: "center" });

      y += rowHeight;
    });

    doc.save("mercuryscript_lexemes.pdf");
  }

  function downloadTextFile(filename, text, mime = "text/plain") {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const clearInputBtn = $(".btn-clear-input");
  const clearOutputBtn = $(".btn-clear-output");

  runBtn?.addEventListener("click", () => {
    const code = textarea?.value ?? "";
    
    // FIX: Use window.MercuryLexer instead of just lex()
    if (window.MercuryLexer) {
        lastTokens = window.MercuryLexer.lex(code);
        renderTokens(lastTokens);

        if (clearOutputBtn) {
            clearOutputBtn.style.display = "block";
        }
    } else {
        console.error("MercuryLexer not found. Is lexer.js loaded?");
    }
  });

  clearInputBtn?.addEventListener("click", () => {
    if (textarea) {
        textarea.value = "";
        textarea.focus();
    }
  });

  clearOutputBtn?.addEventListener("click", () => {
    clearTable();
    lastTokens = [];
    clearOutputBtn.style.display = "none";
  });

  exportCsvBtn?.addEventListener("click", () => {
    if (!lastTokens.length) {
      alert("No tokens to export. Click RUN first.");
      return;
    }
    const csv = toCSV(lastTokens);
    downloadTextFile("mercuryscript_lexemes.csv", csv, "text/csv");
  });

  // calls generatePDF instead of exportPDF
  exportPdfBtn?.addEventListener("click", () => {
    if (!lastTokens.length) {
      alert("No tokens to export. Click RUN first.");
      return;
    }
    generatePDF(lastTokens);
  });
})();

  function downloadTextFile(filename, text, mime = "text/plain") {
    const blob = new Blob([text], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const clearInputBtn = $(".btn-clear-input");
  const clearOutputBtn = $(".btn-clear-output");

  runBtn?.addEventListener("click", () => {
    const code = textarea?.value ?? "";

    if (!code.trim()) {
            alert("Empty input! Please type some code.");
            return;
        }
    
    if (window.MercuryLexer) {
        lastTokens = window.MercuryLexer.lex(code);
        renderTokens(lastTokens);

        if (clearOutputBtn) {
            clearOutputBtn.style.display = "block";
        }
    } else {
        console.error("MercuryLexer not found. Is lexer.js loaded?");
    }
  });

  clearInputBtn?.addEventListener("click", () => {
    if (textarea) {
        textarea.value = "";
        textarea.focus();
    }
  });

  clearOutputBtn?.addEventListener("click", () => {
    clearTable();
    lastTokens = [];
    clearOutputBtn.style.display = "none";
  });

  exportCsvBtn?.addEventListener("click", () => {
    if (!lastTokens.length) {
      alert("No tokens to export. Click RUN first.");
      return;
    }
    const csv = toCSV(lastTokens);
    downloadTextFile("mercuryscript_lexemes.csv", csv, "text/csv");
  });

  // calls generatePDF instead of exportPDF
  exportPdfBtn?.addEventListener("click", () => {
    if (!lastTokens.length) {
      alert("No tokens to export. Click RUN first.");
      return;
    }
    generatePDF(lastTokens);
  });
})();