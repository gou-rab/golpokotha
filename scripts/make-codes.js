// Usage: node scripts/make-codes.js lifetime 5   (or: monthly 10)
// Paste the printed codes into the PRO_CODES environment variable on Render (comma-separated).
import crypto from 'node:crypto';
const [, , kind = 'lifetime', n = '5'] = process.argv;
const prefix = kind.startsWith('life') ? 'LIFE' : 'MON';
const codes = Array.from({ length: +n }, () => `${prefix}-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`);
console.log(codes.join(','));
