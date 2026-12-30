(function (global) {
  'use strict';

  const DEV_SALT = 'siyanati_dev_v9_salt_2026';

  // Pure-JS SHA-256 (works identically on HTTPS, localhost, AND local file://)
  function sha256(ascii) {
    const bytes = new TextEncoder().encode(String(ascii));
    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const bitLen = bytes.length * 8;
    const paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
    const msg = new Uint8Array(paddedLen);
    msg.set(bytes);
    msg[bytes.length] = 0x80;
    const dv = new DataView(msg.buffer);
    dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

    const W = new Uint32Array(64);
    for (let i = 0; i < paddedLen; i += 64) {
      for (let t = 0; t < 16; t++) W[t] = dv.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = ((W[t - 15] >>> 7) | (W[t - 15] << 25)) ^ ((W[t - 15] >>> 18) | (W[t - 15] << 14)) ^ (W[t - 15] >>> 3);
        const s1 = ((W[t - 2] >>> 17) | (W[t - 2] << 15)) ^ ((W[t - 2] >>> 19) | (W[t - 2] << 13)) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let t = 0; t < 64; t++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[t] + W[t]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H = [
        (H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0,
        (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0
      ];
    }
    return H.map((v) => v.toString(16).padStart(8, '0')).join('');
  }

  function hashDevPassword(password) {
    return sha256(DEV_SALT + '::' + String(password || ''));
  }

  // Pure-JS SHA-1 & HMAC-SHA1 for RFC 6238 TOTP (Google Authenticator compatible)
  function sha1Bytes(msgBytes) {
    const bitLen = msgBytes.length * 8;
    const paddedLen = (((msgBytes.length + 9 + 63) >> 6) << 6);
    const msg = new Uint8Array(paddedLen);
    msg.set(msgBytes);
    msg[msgBytes.length] = 0x80;
    const dv = new DataView(msg.buffer);
    dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);

    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    const w = new Uint32Array(80);
    for (let i = 0; i < paddedLen; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4, false);
      for (let t = 16; t < 80; t++) {
        const n = w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16];
        w[t] = ((n << 1) | (n >>> 31)) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let t = 0; t < 80; t++) {
        let f, k;
        if (t < 20) { f = (b & c) | ((~b) & d); k = 0x5a827999; }
        else if (t < 40) { f = b ^ c ^ d; k = 0x6ed9eba1; }
        else if (t < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8f1bbcdc; }
        else { f = b ^ c ^ d; k = 0xca62c1d6; }
        const temp = ((((a << 5) | (a >>> 27)) >>> 0) + f + e + k + w[t]) >>> 0;
        e = d; d = c; c = ((b << 30) | (b >>> 2)) >>> 0; b = a; a = temp;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20);
    const odv = new DataView(out.buffer);
    odv.setUint32(0, h0, false); odv.setUint32(4, h1, false); odv.setUint32(8, h2, false);
    odv.setUint32(12, h3, false); odv.setUint32(16, h4, false);
    return out;
  }

  function hmacSha1(keyBytes, dataBytes) {
    const blockSize = 64;
    let key = keyBytes.length > blockSize ? sha1Bytes(keyBytes) : keyBytes;
    const oKey = new Uint8Array(blockSize);
    const iKey = new Uint8Array(blockSize);
    for (let i = 0; i < blockSize; i++) {
      const k = i < key.length ? key[i] : 0;
      oKey[i] = k ^ 0x5c;
      iKey[i] = k ^ 0x36;
    }
    const inner = new Uint8Array(blockSize + dataBytes.length);
    inner.set(iKey, 0);
    inner.set(dataBytes, blockSize);
    const innerHash = sha1Bytes(inner);
    const outer = new Uint8Array(blockSize + 20);
    outer.set(oKey, 0);
    outer.set(innerHash, blockSize);
    return sha1Bytes(outer);
  }

  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

  function base32ToBytes(str) {
    const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0, val = 0;
    const out = [];
    for (let i = 0; i < clean.length; i++) {
      val = (val << 5) | B32.indexOf(clean[i]);
      bits += 5;
      if (bits >= 8) {
        out.push((val >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    return new Uint8Array(out);
  }

  function generateTotpSecret(len) {
    len = len || 20;
    const arr = new Uint8Array(len);
    if (global.crypto && global.crypto.getRandomValues) {
      global.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    let s = '';
    for (let i = 0; i < len; i++) s += B32[arr[i] % 32];
    return s;
  }

  function computeTotp(secret, stepOffset) {
    const key = base32ToBytes(secret);
    const counter = Math.floor(Date.now() / 1000 / 30) + (stepOffset || 0);
    const buf = new Uint8Array(8);
    const dv = new DataView(buf.buffer);
    dv.setUint32(0, Math.floor(counter / 0x100000000), false);
    dv.setUint32(4, counter >>> 0, false);
    const hmac = hmacSha1(key, buf);
    const off = hmac[hmac.length - 1] & 0x0f;
    const code = (((hmac[off] & 0x7f) << 24) | ((hmac[off + 1] & 0xff) << 16) | ((hmac[off + 2] & 0xff) << 8) | (hmac[off + 3] & 0xff)) % 1000000;
    return String(code).padStart(6, '0');
  }

  function verifyTotp(secret, userCode) {
    const clean = String(userCode || '').replace(/[^\d]/g, '');
    if (clean.length !== 6 || !secret) return false;
    for (let offset = -1; offset <= 1; offset++) {
      if (computeTotp(secret, offset) === clean) return true;
    }
    return false;
  }

  function buildTotpUri(email, secret) {
    const issuer = 'Siyanati';
    const label = encodeURIComponent(`${issuer}:${email}`);
    return `otpauth://totp/${label}?secret=${encodeURIComponent(secret)}&issuer=${encodeURIComponent(issuer)}&digits=6&period=30`;
  }

  global.SiyanatiSecurity = {
    sha256,
    hashDevPassword,
    generateTotpSecret,
    computeTotp,
    verifyTotp,
    buildTotpUri
  };
})(window);
