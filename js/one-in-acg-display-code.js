// Display-only card codes for the community wall.
(() => {
  'use strict';

  function hash32(text) {
    let value = 2166136261;
    for (const symbol of String(text)) {
      value ^= symbol.codePointAt(0);
      value = Math.imul(value, 16777619);
    }
    value ^= value >>> 16;
    value = Math.imul(value, 2246822507);
    value ^= value >>> 13;
    return value >>> 0;
  }

  function checksum(payload) {
    return hash32(payload).toString(36).toUpperCase().padStart(7, '0').slice(-4);
  }

  function encode(person) {
    if (!person || !Number.isSafeInteger(person.id) || person.id <= 0) throw new TypeError('Invalid card');
    const edition = person.edition === 'foil' ? 'F' : person.edition === 'misprint' ? 'M' : 'N';
    const printId = edition === 'M' ? String(person.printId || '').toLowerCase() : '0';
    if (edition === 'M' && !/^[0-9a-f]{12}$/.test(printId)) throw new TypeError('Invalid print id');
    const marker = person.legendary ? `L${edition}` : edition;
    const payload = `${person.id.toString(36).toUpperCase()}-${marker}-${printId.toUpperCase()}`;
    return `ACG1-${payload}-${checksum(payload)}`;
  }

  function decode(code) {
    const text = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    const match = /^ACG1-([0-9A-Z]{1,10})-(L?[NFM])-([0-9A-F]{1,12})-([0-9A-Z]{4})$/.exec(text);
    if (!match) return null;
    const [, idBase, marker, printText, sum] = match;
    const payload = `${idBase}-${marker}-${printText}`;
    const legendary = marker.startsWith('L'), editionCode = marker.at(-1);
    if (checksum(payload) !== sum) return null;
    const id = parseInt(idBase, 36);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    if (editionCode === 'M' && printText.length !== 12) return null;
    if (editionCode !== 'M' && printText !== '0') return null;
    return {
      id,
      age: 0,
      legendary,
      kind: legendary ? 'lr' : editionCode === 'N' ? 'ur' : editionCode === 'F' ? 'foil' : 'misprint',
      edition: editionCode === 'N' ? '' : editionCode === 'F' ? 'foil' : 'misprint',
      printId: editionCode === 'M' ? printText.toLowerCase() : undefined
    };
  }

  window.oneInAcgDisplayCode = { encode, decode };
})();
