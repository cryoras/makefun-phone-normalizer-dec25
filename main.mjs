// Fastest Phone Normalizer: one pass over the input bytes, no strings per line.
// The seven steps and the 46-code table are from the competition rules.
// This file is imported by a one-line main.ts so Node does not spend time
// stripping types from the whole program on every run.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir)[0];
let buf = readFileSync(inDir + "/" + name);
// The rules say every line ends with LF (some with CR LF). If a final LF is
// missing anyway, add one so the loop below finalizes that last line too.
if (buf.length && buf[buf.length - 1] !== 10) buf = Buffer.concat([buf, Buffer.from("\n")]);
const len = buf.length;

// Calling-code table: code, trunk flag (1 = drop one leading 0 of the
// national part), and a bitmask of allowed national lengths (bit L set
// means length L is allowed). Stored by code value; no code in the table
// is a prefix of another, so a 2-digit hit is final and otherwise the
// 3-digit code is tried.
const rows = [
  1, 0, 1024, 20, 1, 1792, 27, 1, 512, 30, 0, 1024, 31, 1, 512,
  32, 1, 768, 33, 1, 512, 34, 0, 512, 39, 0, 4032, 40, 1, 512,
  41, 1, 512, 44, 1, 1536, 45, 0, 256, 46, 1, 896, 47, 0, 256,
  48, 0, 512, 49, 1, 4032, 51, 1, 768, 52, 0, 1024, 55, 1, 3072,
  56, 0, 512, 60, 1, 1792, 61, 1, 512, 64, 1, 1792, 65, 0, 256,
  66, 1, 768, 81, 1, 1536, 82, 1, 1792, 84, 1, 1536, 86, 1, 3072,
  90, 1, 1024, 91, 1, 1024, 92, 1, 1536, 94, 1, 512, 212, 1, 512,
  234, 1, 1280, 254, 1, 512, 351, 0, 512, 353, 1, 896, 380, 1, 512,
  420, 0, 512, 852, 0, 256, 886, 1, 768, 966, 1, 512, 971, 1, 768,
  972, 1, 768,
];
const table = new Uint16Array(1000);
for (let i = 0; i < rows.length; i += 3) table[rows[i]] = rows[i + 2] | rows[i + 1];

let cap = len + (len >> 2) + 64;
let out = Buffer.allocUnsafe(cap);
let o = 0;
const d = new Uint8Array(32); // digits of the current number part

// Per-line state. state: 0 number part, 1 extension marker seen and no
// digit yet, 2 extension digits, 3 blanks after extension digits,
// 4 line already INVALID, skip to the line end.
let n = 0, plus = 0, bad = 0, state = 0, tail = 0;

for (let i = 0; i < len; i++) {
  const b = buf[i];
  if (b === 10) {
    // End of line: apply steps 3 to 7 to the collected digits.
    if (o + 16 > cap) {
      const bigger = Buffer.allocUnsafe(cap * 2);
      out.copy(bigger, 0, 0, o);
      out = bigger;
      cap *= 2;
    }
    let ok = 0;
    if (!bad && state !== 1 && n !== 0) {
      if (!plus && n === 10 && d[0] >= 2) {
        // Step 3 case 5: ten digits, first 2-9, North American national.
        out[o++] = 43;
        out[o++] = 49;
        for (let j = 0; j < 10; j++) out[o++] = d[j] + 48;
        out[o++] = 10;
        ok = 1;
      } else {
        let s = 0, proceed = 1;
        if (!plus && d[0] === 0) {
          if (n > 1 && d[1] === 0) s = 2; // 00 prefix
          else if (n > 2 && d[1] === 1 && d[2] === 1) s = 3; // 011 prefix
          else proceed = 0; // trunk 0 with no country named
        }
        if (proceed) {
          const m = n - s;
          let info = 0, codeLen = 0, k2 = 0;
          if (d[s] === 1) {
            info = table[1];
            codeLen = 1;
          } else if (m >= 2 && d[s] !== 0) { // no calling code begins with 0
            k2 = d[s] * 10 + d[s + 1];
            info = table[k2];
            codeLen = 2;
            if (!info && m >= 3) {
              info = table[k2 * 10 + d[s + 2]];
              codeLen = 3;
              k2 = 0;
            }
          }
          if (info) {
            let nat = s + codeLen;
            let natLen = m - codeLen;
            let dropped = -1;
            if ((info & 1) && natLen > 0 && d[nat] === 0) {
              dropped = nat;
              nat++;
              natLen--;
            }
            if (
              natLen >= 6 && natLen <= 11 && ((info >> natLen) & 1) &&
              (d[nat] !== 0 || k2 === 39) && // Italy keeps its 0
              (codeLen !== 1 || d[nat] >= 2) // +1 national starts 2-9
            ) {
              out[o++] = 43;
              for (let j = s; j < n; j++) if (j !== dropped) out[o++] = d[j] + 48;
              out[o++] = 10;
              ok = 1;
            }
          }
        }
      }
    }
    if (!ok) {
      out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
      out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
    }
    n = 0; plus = 0; bad = 0; state = 0; tail = 0;
  } else if (b === 13) {
    // CR of a CR LF line end: not part of the line.
  } else if (state === 0) {
    if (b >= 48 && b <= 57) {
      if (n < 32) d[n] = b - 48;
      // No valid reading has more than 17 digits (011 + a 2-digit code +
      // a trunk 0 + an 11-digit national number), so this settles it.
      if (++n > 17) { bad = 1; state = 4; }
    } else if (b === 43) { // +
      if (plus || n) { bad = 1; state = 4; } else plus = 1;
    } else if (b === 32 || b === 9 || b === 45 || b === 46 || b === 47 || b === 40 || b === 41) {
      // Noise: space, tab, hyphen, dot, slash, brackets.
    } else if (b === 35) { // # extension marker
      state = 1; tail = 0;
    } else if ((b >= 65 && b <= 90) || (b >= 97 && b <= 122)) {
      // First letter: the tail must be an extension. Markers, any case:
      // x, ext, ext., extension. Peeking past the line end is safe: the
      // LF there matches none of the marker letters.
      const c = b | 32;
      if (c === 120) { // x
        state = 1; tail = 0;
      } else if (c === 101 && (buf[i + 1] | 32) === 120 && (buf[i + 2] | 32) === 116) { // ext
        if (
          (buf[i + 3] | 32) === 101 && (buf[i + 4] | 32) === 110 &&
          (buf[i + 5] | 32) === 115 && (buf[i + 6] | 32) === 105 &&
          (buf[i + 7] | 32) === 111 && (buf[i + 8] | 32) === 110
        ) i += 8; // extension
        else if (buf[i + 3] === 46) i += 3; // ext.
        else i += 2; // ext
        state = 1; tail = 0;
      } else {
        bad = 1; state = 4;
      }
    } else {
      bad = 1; state = 4;
    }
  } else if (state === 1) {
    if (b >= 48 && b <= 57) { state = 2; tail = 1; }
    else if (b !== 32 && b !== 9) { bad = 1; state = 4; }
  } else if (state === 2) {
    if (b >= 48 && b <= 57) { if (++tail > 6) { bad = 1; state = 4; } }
    else if (b === 32 || b === 9) state = 3;
    else { bad = 1; state = 4; }
  } else if (state === 3) {
    if (b !== 32 && b !== 9) { bad = 1; state = 4; }
  }
  // state 4: already INVALID, ignore the rest of the line.
}

const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
writeFileSync(outDir + "/" + outName, out.subarray(0, o));
