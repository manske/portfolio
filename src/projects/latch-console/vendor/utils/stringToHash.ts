// GENERATED copy of console src/utils/stringToHash.ts (scripts/sync-console-styles.mjs). Do not edit.
const murmurHash3 = (x: string, seed = 0) => {
  // https://en.wikipedia.org/wiki/MurmurHash
  // note that most implementations incorrectly assume `codePointAt` is 8 bit

  const c1 = 0xcc_9e_2d_51;
  const c2 = 0x1b_87_35_93;

  const r1 = 15;
  const r2 = 13;

  const m = 5;
  const n = 0xe6_54_6b_64;

  let res = seed;
  let i = 0;
  while (i < x.length - 1) {
    let chunk = ((x.codePointAt(i) ?? 0) << 16) | (x.codePointAt(i + 1) ?? 0);

    chunk = Math.imul(chunk, c1);
    chunk = (chunk << r1) | (chunk >>> (32 - r1));
    chunk = Math.imul(chunk, c2);

    res ^= chunk;
    res = (res << r2) | (res >>> (32 - r2));
    res = Math.imul(res, m) + n;

    i += 2;
  }

  if (i < x.length) {
    // have one codepoint left
    let chunk = x.codePointAt(i) ?? 0;
    chunk = Math.imul(chunk, c1);
    chunk = (chunk << r1) | (chunk >>> (32 - r1));
    chunk = Math.imul(chunk, c2);

    res ^= chunk;
  }

  res ^= x.length;
  res ^= res >>> 16;
  res = Math.imul(res, 0x85_eb_ca_6b);
  res ^= res >>> 13;
  res = Math.imul(res, 0xc2_b2_ae_35);
  res ^= res >>> 16;

  return res >>> 0;
};

export const stringToHash = murmurHash3;
