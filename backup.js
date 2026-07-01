/* MercuryScript Lexical Analyzer (Mercury-Swift UI)
 * Outputs: LN | Lexeme | Token
 *
 * Token references based on your PDF tables:
 * - Assignment ops: assign, add_assign, sub_assign, mul_assign, div_assign, mod_assign
 * - Arithmetic ops: add_op, sub_op, mul_op, div_op, mod_op, exp_op
 * - Unary ops: inc_op, dec_op
 * - Logical ops: log_not, log_and, log_or, log_xor
 * - Relational ops: rel_eq, rel_ne, rel_gt, rel_lt, rel_ge, rel_le
 * - Delimiters/brackets: colon, comma, paren, s_brack, c_brack, end
 * - Keywords: gb, const, if, then, elif, else, for, while, in, do, cont, br, switch, case, def, ret, func, end
 * - Data types: var, int, flt, db, ch, str, bool, void
 */

(function () {
  // ----------------------------
  // DOM helpers
  // ----------------------------
  const $ = (sel) => document.querySelector(sel);

  const runBtn = $(".btn-run");
  const textarea = $("textarea");
  const tableBody = $(".table-body");

  // Ensure we have two export buttons; if HTML not edited, create them beside existing .btn-export
  let exportCsvBtn = $(".btn-export-csv");
  let exportPdfBtn = $(".btn-export-pdf");
  const legacyExportBtn = $(".btn-export");

  if (!exportCsvBtn || !exportPdfBtn) {
    // If there is a legacy EXPORT button, replace it with 2 buttons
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

  // ----------------------------
  // Token tables (from PDF)
  // ----------------------------
  const KEYWORDS = new Map([
    // Core keywords (token column in PDF)
    ["global", "gb"],
    ["constant", "const"],
    ["if", "if"],
    ["then", "then"],
    ["elif", "elif"],
    ["else", "else"],
    ["for", "for"],
    ["while", "while"],
    ["in", "in"],
    ["do", "do"],
    ["continue", "cont"],
    ["break", "br"],
    ["switch", "switch"],
    ["case", "case"],
    ["default", "def"],
    ["return", "ret"],
    ["function", "func"],
    ["end", "end"],

    // Data types
    ["var", "var"],
    ["integer", "int"],
    ["int", "int"],       // allow shorthand used in samples
    ["float", "flt"],
    ["flt", "flt"],       // allow shorthand used in samples
    ["double", "db"],
    ["db", "db"],         // allow shorthand used in samples
    ["character", "ch"],
    ["char", "ch"],       // allow shorthand used in samples
    ["string", "str"],
    ["str", "str"],       // allow shorthand used in samples
    ["boolean", "bool"],
    ["bool", "bool"],     // allow shorthand used in samples
    ["void", "void"],

    // Reserved words / literals
    ["self", "slf"],
    ["delta", "dlt"],
    ["nil", "nil"],
    ["true", "bool_lit"],
    ["false", "bool_lit"],
  ]);

  // Reserved functions (PDF marks token as id; we’ll keep id for these)
  const RESERVED_FUNCTIONS = new Set([
    "scan", "print", "move", "moveAndSlide", "rotates", "scales",
    "anchors", "vector2", "direction", "free"
  ]);

  // Multi-char operators first (longest-match)
  const OPERATORS = new Map([
    // Assignment ops
    ["+=", "add_assign"],
    ["-=", "sub_assign"],
    ["*=", "mul_assign"],
    ["/=", "div_assign"],
    ["%=", "mod_assign"],
    ["=", "assign"],

    // Relational ops
    ["==", "rel_eq"],
    ["!=", "rel_ne"],
    [">=", "rel_ge"],
    ["<=", "rel_le"],
    [">", "rel_gt"],
    ["<", "rel_lt"],

    // Logical ops (symbol + word forms)
    ["&&", "log_and"],
    ["||", "log_or"],
    ["!", "log_not"],
    ["~", "log_xor"],

    // Unary ops
    ["++", "inc_op"],
    ["--", "dec_op"],

    // Arithmetic ops
    ["+", "add_op"],
    ["-", "sub_op"],
    ["*", "mul_op"],
    ["/", "div_op"],
    ["%", "mod_op"],
    ["^", "exp_op"],
  ]);

  // Delimiters / brackets (PDF tokens)
  const PUNCT = new Map([
    [";", "colon"],
    [",", "comma"],
    ["(", "paren"],
    [")", "paren"],
    ["[", "s_brack"],
    ["]", "s_brack"],
    ["{", "c_brack"],
    ["}", "c_brack"],
  ]);

  // Word-based logical ops
  const WORD_LOGICAL = new Map([
    ["and", "log_and"],
    ["or", "log_or"],
    ["not", "log_not"],
    ["xor", "log_xor"],
  ]);

  // ----------------------------
  // Lexer
  // ----------------------------
  function isAlpha(ch) {
    return /[A-Za-z]/.test(ch);
  }
  function isAlnum(ch) {
    return /[A-Za-z0-9]/.test(ch);
  }
  function isDigit(ch) {
    return /[0-9]/.test(ch);
  }

  function lex(source) {
    const tokens = [];
    let i = 0;
    let line = 1;

    const push = (lexeme, token, ln = line) => {
      tokens.push({ line: ln, lexeme, token });
    };

    while (i < source.length) {
      const ch = source[i];

      // Newline
      if (ch === "\n") {
        line++;
        i++;
        continue;
      }

      // Whitespace
      if (ch === " " || ch === "\t" || ch === "\r") {
        i++;
        continue;
      }

      // Single-line comment //
      if (ch === "/" && source[i + 1] === "/") {
        const startLine = line;
        let j = i;
        while (j < source.length && source[j] !== "\n") j++;
        const comment = source.slice(i, j);
        push(comment, "comment", startLine);
        i = j;
        continue;
      }

      // Multi-line comment /* ... */
      if (ch === "/" && source[i + 1] === "*") {
        const startLine = line;
        let j = i + 2;
        while (j < source.length && !(source[j] === "*" && source[j + 1] === "/")) {
          if (source[j] === "\n") line++;
          j++;
        }
        j = Math.min(j + 2, source.length);
        const comment = source.slice(i, j);
        push(comment, "comment", startLine);
        i = j;
        continue;
      }

      // String literal "..." (supports escaped quotes)
      if (ch === '"') {
        const startLine = line;
        let j = i + 1;
        let value = '"';
        while (j < source.length) {
          const cj = source[j];
          value += cj;

          if (cj === "\n") line++;

          if (cj === "\\" && j + 1 < source.length) {
            // include escaped char
            value += source[j + 1];
            j += 2;
            continue;
          }

          if (cj === '"') {
            j++;
            break;
          }
          j++;
        }
        push(value, "str_lit", startLine);
        i = j;
        continue;
      }

      // Character literal 'A' (basic support)
      if (ch === "'") {
        const startLine = line;
        let j = i + 1;
        let value = "'";
        while (j < source.length) {
          const cj = source[j];
          value += cj;

          if (cj === "\n") line++;

          if (cj === "\\" && j + 1 < source.length) {
            value += source[j + 1];
            j += 2;
            continue;
          }

          if (cj === "'") {
            j++;
            break;
          }
          j++;
        }
        push(value, "ch_lit", startLine);
        i = j;
        continue;
      }

      // Number: int / float / double (we’ll output as num_lit)
      if (isDigit(ch)) {
        const startLine = line;
        let j = i;

        while (j < source.length && isDigit(source[j])) j++;

        // decimal part
        if (source[j] === "." && isDigit(source[j + 1])) {
          j++; // dot
          while (j < source.length && isDigit(source[j])) j++;
        }

        const num = source.slice(i, j);
        push(num, "num_lit", startLine);
        i = j;
        continue;
      }

      // Identifier / keyword (Alphabet(Alphabet+Digits)* from PDF)
      if (isAlpha(ch)) {
        const startLine = line;
        let j = i + 1;
        while (j < source.length && isAlnum(source[j])) j++;
        const word = source.slice(i, j);

        // Word-based logical operators
        if (WORD_LOGICAL.has(word)) {
          push(word, WORD_LOGICAL.get(word), startLine);
        }
        // Keywords / reserved words / types
        else if (KEYWORDS.has(word)) {
          push(word, KEYWORDS.get(word), startLine);
        }
        // Reserved functions (scan(), print(), etc.) token shown as "id" in your PDF
        else if (RESERVED_FUNCTIONS.has(word)) {
          push(word, "id", startLine);
        }
        // Normal identifier
        else {
          push(word, "id", startLine);
        }

        i = j;
        continue;
      }

      // Operators (longest match)
      let matchedOp = null;
      // check 2-char then 1-char (and also 3? not needed here)
      const two = source.slice(i, i + 2);
      const one = source.slice(i, i + 1);

      if (OPERATORS.has(two)) matchedOp = two;
      else if (OPERATORS.has(one)) matchedOp = one;

      if (matchedOp) {
        push(matchedOp, OPERATORS.get(matchedOp), line);
        i += matchedOp.length;
        continue;
      }

      // Punctuation / brackets
      if (PUNCT.has(ch)) {
        push(ch, PUNCT.get(ch), line);
        i++;
        continue;
      }

      // Unknown token
      push(ch, "invalid", line);
      i++;
    }

    return tokens;
  }

  // ----------------------------
  // Render table
  // ----------------------------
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

  // ----------------------------
  // Export CSV
  // ----------------------------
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

  // ----------------------------
  // Export PDF (jsPDF)
  // ----------------------------
  function exportPDF(tokenList) {
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("jsPDF not found. Add the jsPDF CDN script to use Export PDF.");
      return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "pt", format: "a4" });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 40;
    const lineHeight = 16;

    let y = margin;

    doc.setFontSize(16);
    doc.text("MercuryScript Lexical Analyzer Output", margin, y);
    y += 22;

    doc.setFontSize(10);
    doc.text("LN", margin, y);
    doc.text("Lexeme", margin + 50, y);
    doc.text("Token", margin + 320, y);
    y += 10;

    doc.line(margin, y, pageWidth - margin, y);
    y += 12;

    for (const t of tokenList) {
      // page break
      if (y > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }

      const ln = String(t.line);
      const lex = String(t.lexeme);
      const tok = String(t.token);

      // Wrap lexeme a bit
      const lexLines = doc.splitTextToSize(lex, 250);

      doc.text(ln, margin, y);
      doc.text(lexLines, margin + 50, y);
      doc.text(tok, margin + 320, y);

      y += Math.max(lineHeight, lexLines.length * lineHeight);
    }

    doc.save("mercuryscript_lexemes.pdf");
  }

  // ----------------------------
  // Wire up buttons
  // ----------------------------
  let lastTokens = [];

  runBtn?.addEventListener("click", () => {
    const code = textarea?.value ?? "";
    lastTokens = lex(code);
    renderTokens(lastTokens);
  });

  exportCsvBtn?.addEventListener("click", () => {
    if (!lastTokens.length) {
      alert("No tokens to export. Click RUN first.");
      return;
    }
    const csv = toCSV(lastTokens);
    downloadTextFile("mercuryscript_lexemes.csv", csv, "text/csv");
  });

  exportPdfBtn?.addEventListener("click", () => {
    if (!lastTokens.length) {
      alert("No tokens to export. Click RUN first.");
      return;
    }
    exportPDF(lastTokens);
  });
})();
