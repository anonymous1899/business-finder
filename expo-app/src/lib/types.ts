export type Business = {
  id: string;
  name: string;
  city: string;
  region: string | null;
  address: string | null;
  phone: string | null;
  email?: string | null;
  emailSource?: string | null;
  description?: string | null;
  openingHours?: string | null;
  category?: string | null;
  sourceIds?: string[];
  lastVerifiedAt?: string | null;
  evidence?: string[];
  website: string | null;
  websiteStatus: string;
  opportunityScore: number | null;
  provenance: { attribution: string; license: string; retrievedAt: string };
};
export type Job = {
  id: string;
  kind?: string;
  status: string;
  error?: string;
  input?: { city: string; region: string; category: string };
};
export type Lead = {
  id: string;
  business: Business;
  status: string;
  notes: string;
};
export type Usage = {
  used: number;
  reserved: number;
  plan: { name: string; credits: number };
};
export type Page<T> = { items: T[]; next?: string | null };
export const states =
  "Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming".split(
    "|",
  );
