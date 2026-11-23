import type { PayoutValue } from "@/lib/payouts";

export function PayoutMethodIcon({ method, className = "h-5 w-5" }: { method: PayoutValue | string; className?: string }) {
  switch (method) {
    case "upi":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#FFF7ED" />
          <path d="M9.8 5.5L14.6 12L9.8 18.5H6.8L11.6 12L6.8 5.5H9.8Z" fill="#EA580C" />
          <path d="M14.2 5.5L19 12L14.2 18.5H11.2L16 12L11.2 5.5H14.2Z" fill="#16A34A" />
        </svg>
      );
    case "paypal":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#EFF6FF" />
          <path d="M9.1 6H13.9C16.2 6 17.5 7.2 17.1 9.5C16.7 12.1 14.9 13.4 12.3 13.4H10.5L9.7 17.6H7.2L9.1 6Z" fill="#003087" />
          <path d="M11.1 8.8H15.1C16.9 8.8 18 9.8 17.7 11.7C17.3 13.8 15.8 14.9 13.6 14.9H12.1L11.4 18.4H9.3L11.1 8.8Z" fill="#0070BA" />
        </svg>
      );
    case "bank":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#EEF2FF" />
          <path d="M12 5L5 8.8V10.2H19V8.8L12 5Z" fill="#4338CA" />
          <path d="M6.8 11.4H8.6V16.2H6.8V11.4ZM11.1 11.4H12.9V16.2H11.1V11.4ZM15.4 11.4H17.2V16.2H15.4V11.4Z" fill="#4F46E5" />
          <rect x="5" y="17.2" width="14" height="1.8" rx="0.9" fill="#312E81" />
        </svg>
      );
    case "usdt":
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#ECFDF5" />
          <path d="M12 4.2L18.8 8.1V15.9L12 19.8L5.2 15.9V8.1L12 4.2Z" fill="#26A17B" />
          <path d="M8.5 8.4H15.5V10H12.85V11.15C14.75 11.24 16.15 11.62 16.15 12.1C16.15 12.58 14.75 12.96 12.85 13.05V16.3H11.15V13.05C9.25 12.96 7.85 12.58 7.85 12.1C7.85 11.62 9.25 11.24 11.15 11.15V10H8.5V8.4ZM12 12.55C13.7 12.55 15.05 12.28 15.05 12.02C15.05 11.77 13.7 11.52 12 11.52C10.3 11.52 8.95 11.77 8.95 12.02C8.95 12.28 10.3 12.55 12 12.55Z" fill="#FFFFFF" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#F3F4F6" />
          <rect x="6" y="7" width="12" height="10" rx="2" stroke="#4B5563" strokeWidth="1.8" />
          <circle cx="15" cy="12" r="1.2" fill="#4B5563" />
        </svg>
      );
  }
}