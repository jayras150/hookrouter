const IPV4_RE =
  /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/;
const IPV6_RE =
  /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$|^::(?:[0-9a-fA-F]{1,4}:){0,6}[0-9a-fA-F]{1,4}$/;

export function isValidIpList(list: string[]): boolean {
  if (!Array.isArray(list)) return false;
  for (const entry of list) {
    const ip = entry.trim();
    if (IPV4_RE.test(ip) || IPV6_RE.test(ip)) continue;
    // Dukungan CIDR: a.b.c.d/len
    const parts = ip.split("/");
    if (parts.length !== 2) return false;
    const [addr, lenStr] = parts;
    const len = Number(lenStr);
    if (!IPV4_RE.test(addr) || !Number.isInteger(len) || len < 0 || len > 32) {
      return false;
    }
  }
  return true;
}