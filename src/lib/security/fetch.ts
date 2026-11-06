import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import ipaddr from "ipaddr.js";
import { normalizeUrl } from "../domain";
export function publicIp(address: string) {
  try {
    let ip = ipaddr.parse(address);
    if (ip.kind() === "ipv6" && (ip as ipaddr.IPv6).isIPv4MappedAddress())
      ip = (ip as ipaddr.IPv6).toIPv4Address();
    return ip.range() === "unicast";
  } catch {
    return false;
  }
}
export async function safeFetch(
  raw: string,
  redirects = 0,
): Promise<{ url: string; status: number; html: string }> {
  const normalized = normalizeUrl(raw);
  if (!normalized || redirects > 4)
    throw new Error("Unsafe URL or redirect limit");
  const url = new URL(normalized);
  if (url.port && url.port !== "80" && url.port !== "443")
    throw new Error("Unsupported port");
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await dns.lookup(hostname, { all: true });
  if (!addresses.length || addresses.some((a) => !publicIp(a.address)))
    throw new Error("Destination blocked");
  const pinned = addresses[0];
  const response = await new Promise<{
    status: number;
    location?: string;
    html: string;
  }>((resolve, reject) => {
    const request = (url.protocol === "https:" ? https : http).request(
      url,
      {
        method: "GET",
        headers: {
          "User-Agent": "BusinessFinder/0.1 website verification",
          Accept: "text/html",
          "Accept-Encoding": "identity",
        },
        lookup: (_host, _options, callback) =>
          callback(null, pinned.address, pinned.family),
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = res.headers.location;
        if (status >= 300 && status < 400) {
          res.resume();
          resolve({ status, location, html: "" });
          return;
        }
        if (!String(res.headers["content-type"] || "").includes("text/html")) {
          res.destroy();
          reject(new Error("Not an HTML document"));
          return;
        }
        let bytes = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => {
          bytes += chunk.length;
          if (bytes > 1024 * 1024) {
            res.destroy();
            reject(new Error("Response exceeds 1 MB"));
          } else chunks.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () =>
          resolve({ status, html: Buffer.concat(chunks).toString("utf8") }),
        );
      },
    );
    const timer = setTimeout(
      () => request.destroy(new Error("Fetch timeout")),
      10000,
    );
    request.on("close", () => clearTimeout(timer));
    request.on("error", reject);
    request.end();
  });
  if (response.status >= 300 && response.status < 400) {
    if (!response.location) throw new Error("Missing redirect target");
    return safeFetch(new URL(response.location, url).toString(), redirects + 1);
  }
  return { url: url.toString(), status: response.status, html: response.html };
}
