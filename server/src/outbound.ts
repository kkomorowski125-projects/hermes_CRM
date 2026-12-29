// Połączenia wychodzące na adresy podane przez użytkowników: tylko publiczny internet, bez przekierowań.
import dns from 'node:dns';
import https from 'node:https';
import net from 'node:net';

const blocked = new net.BlockList();
for (const [a, p] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]] as const) blocked.addSubnet(a, p, 'ipv4');
/* z IPv6 publiczny jest tylko zakres 2000::/3, a w nim odpadają tunele i adresy przykładowe */
const global6 = new net.BlockList();
global6.addSubnet('2000::', 3, 'ipv6');
for (const [a, p] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16]] as const) blocked.addSubnet(a, p, 'ipv6');

/** Czy adres IP należy do publicznego internetu */
export function isPublicIp(ip: string): boolean {
  const v = net.isIP(ip);
  if (v === 4) return !blocked.check(ip, 'ipv4');
  if (v === 6) return global6.check(ip, 'ipv6') && !blocked.check(ip, 'ipv6');
  return false;
}
const hostOf = (u: URL) => u.hostname.replace(/^\[|\]$/g, '');

/** Czy adres wolno zapisać: https, bez hasła w adresie i nie wprost do sieci wewnętrznej. Nazwy sprawdza dopiero połączenie. */
export function allowedUrl(raw: string): boolean {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  const h = hostOf(u).toLowerCase().replace(/\.$/, '');
  if (u.protocol !== 'https:' || u.username || u.password) return false;
  if (net.isIP(h)) return isPublicIp(h);
  return h.includes('.') && !/\.(localhost|local|internal|lan|home\.arpa)$/.test(h);
}

/** Rozwiązuje nazwę i odrzuca ją, gdy choć jeden adres jest wewnętrzny. Działa w chwili połączenia, więc podmiana DNS nic nie daje. */
export const publicLookup: net.LookupFunction = (host, opts, cb) => {
  dns.lookup(host, { ...opts, all: true }, (err, list) => {
    if (err) return cb(err, '', 0);
    const all = list as dns.LookupAddress[];
    if (!all.length || all.some(a => !isPublicIp(a.address))) return cb(Object.assign(new Error('Adres wewnętrzny'), { code: 'EBLOCKED' }), '', 0);
    if (opts.all) return (cb as any)(null, all);
    cb(null, all[0].address, all[0].family);
  });
};

/** POST na publiczny adres https. Zwraca kod odpowiedzi; przekierowanie nie jest wykonywane. */
export function postPublic(url: string, headers: Record<string, string>, body: string, timeout = 8000): Promise<number> {
  return new Promise((resolve, reject) => {
    if (!allowedUrl(url)) return reject(new Error('Adres niedozwolony'));
    const req = https.request(url, { method: 'POST', headers: { ...headers, 'content-length': String(Buffer.byteLength(body)) }, lookup: publicLookup, agent: false, signal: AbortSignal.timeout(timeout) },
      res => { resolve(res.statusCode || 0); res.destroy(); });
    req.on('error', reject);
    req.end(body);
  });
}
