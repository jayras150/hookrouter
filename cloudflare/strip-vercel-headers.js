// Cloudflare Worker: hapus header yang membocorkan origin Vercel.
// Deploy di Workers & Pages -> Create Worker -> tempel kode ini -> Deploy,
// lalu tambahkan route untuk www.hookclip.pro/* dan hookclip.pro/*.

const STRIP = [
  "server",
  "x-vercel-id",
  "x-vercel-cache",
  "x-matched-path",
  "x-vercel-ip-country",
  "x-vercel-ip-city",
  "x-vercel-ip-latitude",
  "x-vercel-ip-longitude",
  "x-vercel-request-id",
  "x-vercel-middleware",
  "x-powered-by",
];

const worker = {
  async fetch(request) {
    const res = await fetch(request);
    const headers = new Headers(res.headers);
    for (const h of STRIP) headers.delete(h);
    return new Response(res.body, {
      status: res.status,
      statusText: res.statusText,
      headers,
    });
  },
};

export default worker;

