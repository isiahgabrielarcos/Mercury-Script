// lexer.js
// Exposes: window.MercuryLexer.lex(source) -> [{ line, lexeme, token }]

(function () {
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
        ["int", "int"],
        ["float", "flt"],
        ["flt", "flt"],
        ["double", "db"],
        ["db", "db"],
        ["character", "ch"],
        ["char", "ch"],
        ["string", "str"],
        ["str", "str"],
        ["boolean", "bool"],
        ["bool", "bool"],
        ["void", "void"],
        
        // Reserved words / literals
        ["self", "slf"],
        ["delta", "dlt"],
        ["nil", "nil"],
        ["true", "bool_lit"],
        ["false", "bool_lit"],
    ])  ;
    
    const OPERATORS = new Map([
        // Assignment
        ["+=", "add_asn"],
        ["-=", "sub_asn"],
        ["*=", "mul_asn"],
        ["/=", "div_asn"],
        ["%=", "mod_asn"],
        ["=", "asn"],
        
        // Relational
        ["==", "rel_eq"],
        ["!=", "rel_ne"],
        [">=", "rel_ge"],
        ["<=", "rel_le"],
        [">", "rel_gt"],
        ["<", "rel_lt"],
        
        // Logical
        ["&&", "log_and"],
        ["||", "log_or"],
        ["!", "log_not"],
        ["~", "log_xor"],
        
        // Unary
        ["++", "inc_op"],
        ["--", "dec_op"],
        
        // Arithmetic
        ["+", "add_op"],
        ["-", "sub_op"],
        ["*", "mul_op"],
        ["/", "div_op"],
        ["%", "mod_op"],
        ["^", "exp_op"],
    ])  ;
    
    const PUNCT = new Map([
        [";", "colon"],
        [",", "comma"],
        ["(", "paren_opn"],
        [")", "paren_cls"],
        ["[", "s_brck_opn"],
        ["]", "s_brck_cls"],
        ["{", "c_brck_opn"],
        ["}", "c_brck_cls"],
        [".", "dot"],
    ])  ;
    
    const WORD_LOGICAL = new Map([
        ["and", "log_and"],
        ["or", "log_or"],
        ["not", "log_not"],
        ["xor", "log_xor"],
    ])  ;
    
    const ALPHA = new Map([
        ["a", true], ["b", true], ["c", true], ["d", true], ["e", true], ["f", true],
        ["g", true], ["h", true], ["i", true], ["j", true], ["k", true], ["l", true],
        ["m", true], ["n", true], ["o", true], ["p", true], ["q", true], ["r", true],
        ["s", true], ["t", true], ["u", true], ["v", true], ["w", true], ["x", true],
        ["y", true], ["z", true],
        
        ["A", true], ["B", true], ["C", true], ["D", true], ["E", true], ["F", true],
        ["G", true], ["H", true], ["I", true], ["J", true], ["K", true], ["L", true],
        ["M", true], ["N", true], ["O", true], ["P", true], ["Q", true], ["R", true],
        ["S", true], ["T", true], ["U", true], ["V", true], ["W", true], ["X", true],
        ["Y", true], ["Z", true],
    ])  ;
    
    const DIGIT = new Map([
        ["0", true], ["1", true], ["2", true], ["3", true], ["4", true],
        ["5", true], ["6", true], ["7", true], ["8", true], ["9", true],
    ])  ;
    
    function isAlpha(ch) {
        return ALPHA.has(ch);
    }   
    function isDigit(ch) {
        return DIGIT.has(ch);
    }   
    function isAlnum(ch) {
        return isAlpha(ch) || isDigit(ch);
    }   

    function isIdChar(ch) {
        return isAlnum(ch) || ch === "_";
    }

    // Build operator start characters from OPERATORS keys (single source of truth)
    const opStartSet = new Set();
    for (const op of OPERATORS.keys()) {
        opStartSet.add(op[0]);
    }

    // Helpers to decide stopping points for "word-like" scans
    function isWhitespace(ch) {
        return ch === " " || ch === "\t" || ch === "\r" || ch === "\n";
    }

    // Anything that clearly separates tokens
    function isSeparator(ch) {
        if (ch === undefined) 
            return true;
        if (isWhitespace(ch)) 
            return true;
        if (PUNCT.has(ch)) 
            return true;
        if (opStartSet.has(ch)) 
            return true;
        return false;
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

            // newline
            if (ch === "\n") { 
                line++; 
                i++; 
                continue; 
            }

            // whitespace
            if (ch === " " || ch === "\t" || ch === "\r") { 
                i++; 
                continue; 
            }

            // // comment (always skip)
            if (ch === "/" && source[i + 1] === "/") {
                const startLine = line;
                let j = i;
                while (j < source.length && source[j] !== "\n") j++;
                // Always skip single-line comments
                i = j;
                continue;
            }
          
            // /* comment */
            if (ch === "/" && source[i + 1] === "*") {
                const startLine = line;
                let j = i + 2;
                let closed = false;

                while (j < source.length) {
                    if (source[j] === "\n") line++;

                    if (source[j] === "*" && source[j + 1] === "/") {
                        j += 2;
                        closed = true;
                        break;
                    }
                    j++;
                }

                const lexeme = source.slice(i, j);
                // Only emit token if unclosed (error case)
                if (!closed) {
                    push(lexeme, "ivld_cmnt", startLine);
                }
                i = j;
                continue;
            }

            // Invalid assignment patterns: =+, =-, =*, =/, =%
            if (ch === "=") {
                const next = source[i + 1];
                if (next === "+" || next === "-" || next === "*" || next === "/" || next === "%") {
                    push(source.slice(i, i + 2), "ivld_asn", line);
                    i += 2;
                    continue;
                }
                // Invalid relational/op patterns: =!, =<, =>
                if (next === "!" || next === "<" || next === ">") {
                    push(source.slice(i, i + 2), "ivld_rel", line);
                    i += 2;
                    continue;
                }
            }
          
            // String literal "..." — if not closed => ivld_string (consume to EOF)
            if (ch === '"') {
                const startLine = line;
                let j = i + 1;
                let value = '"';
                let closed = false;

                while (j < source.length) {
                    const cj = source[j];
                    value += cj;

                    if (cj === "\n") line++;

                    // escape
                    if (cj === "\\" && j + 1 < source.length) {
                        value += source[j + 1];
                        j += 2;
                        continue;
                    }

                    if (cj === '"') {
                        j++;
                        closed = true;
                        break;
                    } 

                    j++;
                }

                push(value, closed ? "str_lit" : "ivld_string", startLine);
                i = j;
                continue;
            }
          
             // Character literal 'x' — if not closed => ivld_ch
            // Should NOT eat everything. Stop after next character / escape.
            if (ch === "'") {
                const startLine = line;
                let j = i + 1;
                let value = "'";

                if (j >= source.length) {
                    push(value, "ivld_ch_lit", startLine);
                    i = j;
                    continue;
                }

                // If escaped char like '\n'
                if (source[j] === "\\" && j + 1 < source.length) {
                    value += source[j] + source[j + 1];
                    j += 2;
                    } else {
                    // normal single char
                    value += source[j];
                    j += 1;
                }

                // Expect closing '
                if (j < source.length && source[j] === "'") {
                    value += "'";
                    j += 1;
                    push(value, "ch_lit", startLine);
                } else {
                    // not closed -> invalid char literal
                    push(value, "ivld_ch_lit", startLine);
                }

                i = j;
                continue;
            }
          
            // Number OR invalid identifier starting with digit
            // Number (int_lit / flt_lit) OR invalid identifier starting with digit
            if (isDigit(ch)) {
                const startLine = line;
                let j = i;

                // read integer part
                while (j < source.length && isDigit(source[j])) j++;

                // Case 1: digits followed immediately by alpha or '_' => invalid identifier (e.g., 2a, 2_x)
                if (isAlpha(source[j]) || source[j] === "_") {
                    let k = j;
                    while (k < source.length && !isSeparator(source[k])) k++;
                    
                    push(source.slice(i, k), "ivld_id", startLine);
                    i = k;
                    
                    continue;
                }

                // Case 2: float form must be digits '.' digits  (e.g., 2.5)
                if (source[j] === ".") {
                    // valid float only if next is a digit
                    if (isDigit(source[j + 1])) {
                        j++; // consume '.'
                        
                        while (j < source.length && isDigit(source[j])) j++;
                        push(source.slice(i, j), "flt_lit", startLine);
                        i = j;
                        continue;
                    } else {
                        // digits followed by '.' but NOT a digit => int then invalid '.'
                        // examples: 2., 2.., 2.a, 2.[, 2.x
                        push(source.slice(i, j), "int_lit", startLine);
                        push(".", "ivld_char", startLine); // only the dot is invalid
                        i = j + 1; // move past '.'
                        continue;
                    }
                }

                // Case 3: pure integer
                push(source.slice(i, j), "int_lit", startLine);
                i = j;
                continue;
            }

          
            // Identifier / Keyword OR invalid identifier with special chars
            if (isAlpha(ch) || ch === "_") {
                const startLine = line;
                let j = i;

                // Consume until separator so we can catch things like "hallo-a" as one lexeme
                while (j < source.length && !isSeparator(source[j])) j++;
                const word = source.slice(i, j);

                // Validate identifier format: allowed only letters/digits/_ and must NOT start with digit (already handled)
                let validId = true;
                for (let p = 0; p < word.length; p++) {
                    if (!isIdChar(word[p])) {
                        validId = false;
                        break;
                    }
                }

                if (!validId) {
                    push(word, "ivld_id", startLine);
                    i = j;
                    continue;
                }

                // Word-based logical ops
                if (WORD_LOGICAL.has(word)) 
                    push(word, WORD_LOGICAL.get(word), startLine);
                else if (KEYWORDS.has(word)) 
                    push(word, KEYWORDS.get(word), startLine);
                else 
                    push(word, "id", startLine);

                i = j;
                continue;
            }
          
            // operators (longest match)
            const two = source.slice(i, i + 2);
            const one = source.slice(i, i + 1);
          
            if (OPERATORS.has(two)) {
                push(two, OPERATORS.get(two), line);
                i += 2;
                continue;
            }
            if (OPERATORS.has(one)) {
                push(one, OPERATORS.get(one), line);
                i += 1;
                continue;
            }
          
            // punctuation
            if (PUNCT.has(ch)) {
                push(ch, PUNCT.get(ch), line);
                i++;
                continue;
            }
          
            // Standalone unknown character => ivld_char
            push(ch, "ivld_char", line);
            i++;
        }
      
        return tokens;
    }
  
    window.MercuryLexer = { lex };
}) ();
    