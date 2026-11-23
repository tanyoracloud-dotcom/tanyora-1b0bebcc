import { Input } from "@/components/ui/input";
import type { BankDetails } from "@/lib/payouts";

type Props = {
  idPrefix: string;
  value: BankDetails;
  onChange: (next: BankDetails) => void;
  required?: boolean;
};

export function BankDetailsFields({ idPrefix, value, onChange, required = false }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div>
        <label htmlFor={`${idPrefix}-bank-name`} className="mb-1.5 block text-sm font-semibold">
          Account Holder Name
        </label>
        <Input
          id={`${idPrefix}-bank-name`}
          required={required}
          maxLength={100}
          placeholder="Full name on bank account"
          value={value.accountName}
          onChange={(e) => onChange({ ...value, accountName: e.target.value })}
          className="h-11 rounded-xl font-medium"
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-bank-number`} className="mb-1.5 block text-sm font-semibold">
          Account Number
        </label>
        <Input
          id={`${idPrefix}-bank-number`}
          required={required}
          inputMode="numeric"
          maxLength={26}
          placeholder="Enter account number"
          value={value.accountNumber}
          onChange={(e) => onChange({ ...value, accountNumber: e.target.value.replace(/[^0-9\s]/g, "") })}
          className="h-11 rounded-xl font-medium tabular-nums"
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-bank-ifsc`} className="mb-1.5 block text-sm font-semibold">
          IFSC Code
        </label>
        <Input
          id={`${idPrefix}-bank-ifsc`}
          required={required}
          maxLength={11}
          placeholder="e.g. SBIN0001234"
          value={value.ifsc}
          onChange={(e) => onChange({ ...value, ifsc: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })}
          className="h-11 rounded-xl font-medium uppercase"
        />
      </div>
    </div>
  );
}