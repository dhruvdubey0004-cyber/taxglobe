const crypto = require('crypto');

let ephemeralVaultKey = null;

function getEncryptionKey() {
  const raw = process.env.DATA_ENCRYPTION_KEY || process.env.JWT_SECRET;
  if (raw && raw.length >= 16) {
    return crypto.createHash('sha256').update(raw).digest(); // 32 bytes AES-256-GCM
  }
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) {
    throw new Error('DATA_ENCRYPTION_KEY or JWT_SECRET is required in production.');
  }
  if (!ephemeralVaultKey) {
    ephemeralVaultKey = crypto.randomBytes(32);
  }
  return ephemeralVaultKey;
}

function encryptSensitive(plainText) {
  if (plainText === null || plainText === undefined) return '';
  const str = String(plainText).trim();
  if (!str) return '';
  if (str.startsWith('enc:v1:')) return str;

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptSensitive(cipherText) {
  if (!cipherText || typeof cipherText !== 'string') return '';
  if (!cipherText.startsWith('enc:v1:')) return cipherText;

  const parts = cipherText.split(':');
  if (parts.length !== 5) return '';

  try {
    const [, , ivHex, tagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return '';
  }
}

function maskAadhar(aadhar) {
  const clean = (decryptSensitive(aadhar) || '').replace(/\s+/g, '');
  if (clean.length < 4) return clean ? 'XXXX' : '';
  return `XXXX-XXXX-${clean.slice(-4)}`;
}

function maskBankAccount(acct) {
  const clean = (decryptSensitive(acct) || '').trim();
  if (clean.length < 4) return clean ? 'XXXX' : '';
  return `XXXX-XXXX-${clean.slice(-4)}`;
}

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

module.exports = {
  encryptSensitive,
  decryptSensitive,
  maskAadhar,
  maskBankAccount,
  hashToken,
};
