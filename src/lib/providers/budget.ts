import { db } from "../firebase/admin";
import { ApiError } from "../auth";
// A shared Firestore transaction caps all worker requests across all instances.
export async function reserveProviderRequest(provider: string) {
  const day = new Date().toISOString().slice(0, 10),
    month = day.slice(0, 7);
  const daily = db().doc("providerUsage/" + provider + "-" + day),
    monthly = db().doc("providerUsage/" + provider + "-" + month);
  await db().runTransaction(async (t) => {
    const [d, m] = await Promise.all([t.get(daily), t.get(monthly)]);
    const dailyCount = d.data()?.count ?? 0,
      monthlyCount = m.data()?.count ?? 0;
    if (
      dailyCount >= Number(process.env.PROVIDER_DAILY_LIMIT || 100) ||
      monthlyCount >= Number(process.env.PROVIDER_MONTHLY_LIMIT || 2000)
    )
      throw new ApiError(
        429,
        "PROVIDER_BUDGET",
        "Provider request budget reached.",
      );
    if (Date.now() - (d.data()?.lastRequestAt ?? 0) < 1500)
      throw new ApiError(
        429,
        "PROVIDER_PACING",
        "Provider request deferred to respect shared pacing.",
      );
    t.set(daily, { count: dailyCount + 1, lastRequestAt: Date.now() });
    t.set(monthly, { count: monthlyCount + 1 });
  });
}
