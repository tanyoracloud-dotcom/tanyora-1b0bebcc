// Single source of truth for payout methods.
// The backend function request_withdrawal accepts exactly these values, so the
// withdrawal form, the admin payout note and the public landing page all read
// from this list instead of repeating method names.

export type PayoutValue = "upi" | "paypal" | "bank" | "usdt";

/** Minimum withdrawal amount in USD, matching public.request_withdrawal. */
export const MIN_WITHDRAWAL_USD = 10;

export type PayoutMethod = {
  value: PayoutValue;
  label: string;
  /** Short line shown under the method name on the public site. */
  hint: string;
  /** Field label used in the withdrawal form. */
  detailsLabel: string;
  /** Field placeholder used in the withdrawal form. */
  placeholder: string;
};

export const PAYOUT_METHODS: PayoutMethod[] = [
  { value: "upi", label: "UPI", hint: "India", detailsLabel: "UPI ID", placeholder: "name@bank" },
  { value: "paypal", label: "PayPal", hint: "PayPal account", detailsLabel: "PayPal email", placeholder: "you@example.com" },
  { value: "bank", label: "Bank Transfer", hint: "Direct to your bank", detailsLabel: "Bank details", placeholder: "Account no, IFSC, account name" },
  { value: "usdt", label: "USDT", hint: "Crypto wallet (TRC-20)", detailsLabel: "USDT wallet address", placeholder: "T…xample (TRC-20)" },
];

export const PAYOUT_METHOD_VALUES: PayoutValue[] = PAYOUT_METHODS.map((m) => m.value);

export function payoutMethod(value: string): PayoutMethod | undefined {
  return PAYOUT_METHODS.find((m) => m.value === value);
}

export type BankDetails = {
  accountName: string;
  accountNumber: string;
  ifsc: string;
};

export const EMPTY_BANK_DETAILS: BankDetails = { accountName: "", accountNumber: "", ifsc: "" };

export function formatBankDetails(b: BankDetails): string {
  const name = b.accountName.trim();
  const num = b.accountNumber.replace(/\s+/g, "").trim();
  const ifsc = b.ifsc.trim().toUpperCase();
  if (!name && !num && !ifsc) return "";
  return `Name: ${name} | A/C: ${num} | IFSC: ${ifsc}`;
}

export function parseBankDetails(raw: string | undefined): BankDetails {
  if (!raw?.trim()) return { ...EMPTY_BANK_DETAILS };
  const nameMatch = raw.match(/Name:\s*([^|]*)/i);
  const numMatch = raw.match(/A\/C:\s*([^|]*)/i);
  const ifscMatch = raw.match(/IFSC:\s*([^|]*)/i);
  if (nameMatch || numMatch || ifscMatch) {
    return {
      accountName: (nameMatch?.[1] ?? "").trim(),
      accountNumber: (numMatch?.[1] ?? "").trim(),
      ifsc: (ifscMatch?.[1] ?? "").trim().toUpperCase(),
    };
  }
  const parts = raw.split(",").map((s) => s.trim());
  if (parts.length >= 3) {
    return { accountNumber: parts[0] ?? "", ifsc: (parts[1] ?? "").toUpperCase(), accountName: parts.slice(2).join(", ") };
  }
  return { accountName: "", accountNumber: raw.trim(), ifsc: "" };
}

export function validateBankDetails(b: BankDetails): string | null {
  const name = b.accountName.trim();
  const num = b.accountNumber.replace(/\s+/g, "").trim();
  const ifsc = b.ifsc.trim().toUpperCase();
  if (name.length < 2) return "Enter the account holder name";
  if (!/^[0-9]{6,22}$/.test(num)) return "Enter a valid bank account number (6-22 digits)";
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) return "Enter a valid 11-character IFSC code (e.g. SBIN0001234)";
  if (formatBankDetails(b).length > 300) return "Bank details are too long";
  return null;
}

/** Sentence used in help copy so the listed methods never drift from the form. */
export const PAYOUT_METHODS_SENTENCE = PAYOUT_METHODS.map((m) => m.label).join(", ").replace(/, ([^,]*)$/, " and $1");
