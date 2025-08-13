export const config = { api: { bodyParser: false } };

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function extractPlist(rawBuf) {
  const raw = rawBuf.toString('utf8');
  const start = raw.indexOf('<?xml');
  const end = raw.indexOf('</plist>');
  if (start !== -1 && end !== -1) {
    return raw.slice(start, end + '</plist>'.length);
  }
  const rawBin = rawBuf.toString('binary');
  const s2 = rawBin.indexOf('<?xml');
  const e2 = rawBin.indexOf('</plist>');
  if (s2 !== -1 && e2 !== -1) {
    return rawBin.slice(s2, e2 + '</plist>'.length);
  }
  return '';
}

function extractField(plist, key) {
  const re = new RegExp(`<key>${key}</key>\\s*<string>([^<]+)`, 'i');
  const m = plist.match(re);
  return m ? m[1] : '';
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const raw = await readRawBody(req);
  const plist = extractPlist(raw);

  const udid = extractField(plist, 'UDID');
  const device = extractField(plist, 'DEVICE_NAME');
  const product = extractField(plist, 'PRODUCT');
  const version = extractField(plist, 'VERSION');

  console.log({ udid, device, product, version });

  const params = new URLSearchParams({
    udid: udid || '',
    device: device || '',
    product: product || '',
    version: version || ''
  }).toString();

  res.setHeader('Location', '/?' + params);
  res.status(302).end();
}
