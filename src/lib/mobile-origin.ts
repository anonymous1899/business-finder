export function mobileOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  const allowed = (
    process.env.MOBILE_ALLOWED_ORIGINS ||
    "capacitor://localhost,https://localhost"
  )
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return allowed.includes(origin);
}

export function mobileCors(req: Request): Headers {
  const headers = new Headers({ Vary: "Origin" });
  const origin = req.headers.get("origin");
  if (mobileOriginAllowed(origin)) {
    headers.set("Access-Control-Allow-Origin", origin!);
    headers.set(
      "Access-Control-Allow-Methods",
      "GET,POST,PATCH,DELETE,OPTIONS",
    );
    headers.set(
      "Access-Control-Allow-Headers",
      "Authorization,Content-Type,Idempotency-Key",
    );
    headers.set("Access-Control-Max-Age", "600");
  }
  return headers;
}
