'use strict';
// Minimal SOAP 1.1 for the NCompass ASMX services: envelope builder and a small XML-to-JS parser.
const NS = 'http://www.findesolutions.com/webservices/';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
// value: undefined = omit; null = xsi:nil; {$array:'long', items:[...]}; plain object = nested elements.
function toXml(name, value) {
  if (value === undefined) return '';
  if (value === null) return `<${name} xsi:nil="true" />`;
  if (value && value.$array) return `<${name}>` + value.items.map(v => toXml(value.$array, v)).join('') + `</${name}>`;
  if (typeof value === 'object') return `<${name}>` + Object.entries(value).map(([k, v]) => toXml(k, v)).join('') + `</${name}>`;
  if (typeof value === 'boolean') return `<${name}>${value ? 'true' : 'false'}</${name}>`;
  return `<${name}>${esc(value)}</${name}>`;
}
// params: array of [name, value] so element order follows the method signature.
function envelope(method, params) {
  return '<?xml version="1.0" encoding="utf-8"?>' +
    '<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">' +
    `<soap:Body><${method} xmlns="${NS}">` + params.map(([k, v]) => toXml(k, v)).join('') + `</${method}></soap:Body></soap:Envelope>`;
}

// ---- parser
function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()];
  });
}
function parseXml(xml) {
  const root = { name: '#root', attrs: {}, children: [], text: '' };
  const stack = [root];
  const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(\/?)([A-Za-z_][\w.\-:]*)((?:\s+[\w.\-:]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(xml))) {
    const top = stack[stack.length - 1];
    if (m[1] !== undefined) top.text += m[1];
    else if (m[3]) {
      const local = m[3].includes(':') ? m[3].split(':').pop() : m[3];
      if (m[2] === '/') { stack.pop(); continue; }
      const attrs = {};
      (m[4] || '').replace(/([\w.\-:]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, k, a, b) => { attrs[k.includes(':') ? k.split(':').pop() : k] = decode(a !== undefined ? a : b); });
      const node = { name: local, attrs, children: [], text: '' };
      top.children.push(node);
      if (m[5] !== '/') stack.push(node);
    } else if (m[6] !== undefined) top.text += decode(m[6]);
  }
  return root;
}
// Element names that are list items in ASMX output, and fields that are always lists.
const ITEM_NAMES = new Set(['NMServiceJob', 'NMServiceJobEntry', 'NMServiceJobStatusHistory', 'string', 'long', 'int',
  'SalespersonModels', 'SalespersonExtras', 'SalespersonWorkRate', 'AttachmentInfo']);
const LIST_FIELDS = new Set(['ServiceJobs', 'ServiceJobEntries', 'StatusHistory', 'Attachments', 'Salespersons', 'ChildJobs', 'Parts', 'ServiceJobsForSpecificItem', 'Extras', 'Codes', 'Rates', 'Tags']);
function toJs(node) {
  if (node.attrs.nil === 'true') return null;
  if (!node.children.length) return LIST_FIELDS.has(node.name) && !node.text.trim() ? [] : node.text;
  const allItems = node.children.every(c => c.name === node.children[0].name) && (ITEM_NAMES.has(node.children[0].name) || LIST_FIELDS.has(node.name));
  if (allItems) return node.children.map(toJs);
  const o = {};
  const repeated = new Set();
  for (const c of node.children) {
    const v = toJs(c);
    if (!Object.prototype.hasOwnProperty.call(o, c.name)) o[c.name] = v;
    else { if (!repeated.has(c.name)) { o[c.name] = [o[c.name]]; repeated.add(c.name); } o[c.name].push(v); }
  }
  return o;
}
function find(node, name) {
  if (node.name === name) return node;
  for (const c of node.children) { const r = find(c, name); if (r) return r; }
  return null;
}
// Returns the <MethodResult> as a JS object; throws on a SOAP fault.
function parseResponse(method, xml) {
  const root = parseXml(xml);
  const fault = find(root, 'Fault');
  if (fault) { const fs = find(fault, 'faultstring'); throw new Error('SOAP fault: ' + (fs ? fs.text : 'unknown')); }
  const res = find(root, method + 'Result');
  if (!res) throw new Error(`no ${method}Result in response`);
  return toJs(res);
}

module.exports = { envelope, parseResponse, parseXml, toJs, NS };
