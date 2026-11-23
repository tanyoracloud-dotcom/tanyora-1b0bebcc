import { describe, expect, it } from 'vitest';
import {
  MIN_WITHDRAWAL_USD,
  PAYOUT_METHODS,
  PAYOUT_METHOD_VALUES,
  PAYOUT_METHODS_SENTENCE,
  formatBankDetails,
  parseBankDetails,
  payoutMethod,
  validateBankDetails,
} from './payouts';

// The backend function request_withdrawal rejects any method outside its own
// whitelist, so the list the app offers must stay exactly in step with it.
const BACKEND_ALLOWED = ['upi', 'paypal', 'bank', 'usdt'];

describe('payout methods', () => {
  it('offers exactly the methods the backend accepts', () => {
    expect([...PAYOUT_METHOD_VALUES].sort()).toEqual([...BACKEND_ALLOWED].sort());
  });

  it('includes USDT crypto with a TRC-20 wallet field', () => {
    const usdt = payoutMethod('usdt');
    expect(usdt?.label).toBe('USDT');
    expect(usdt?.detailsLabel).toBe('USDT wallet address');
    expect(usdt?.placeholder).toContain('TRC-20');
  });

  it('names every method in the help sentence', () => {
    for (const m of PAYOUT_METHODS) expect(PAYOUT_METHODS_SENTENCE).toContain(m.label);
    expect(PAYOUT_METHODS_SENTENCE).toMatch(/ and /);
  });

  it('enforces the $10 minimum withdrawal threshold', () => {
    expect(MIN_WITHDRAWAL_USD).toBe(10);
  });
});

describe('bank transfer details', () => {
  it('formats and parses separate account name, number and IFSC fields', () => {
    const formatted = formatBankDetails({
      accountName: '  Ahsan Khan ',
      accountNumber: '1234 5678 9012',
      ifsc: 'sbin0001234',
    });
    expect(formatted).toBe('Name: Ahsan Khan | A/C: 123456789012 | IFSC: SBIN0001234');
    expect(parseBankDetails(formatted)).toEqual({
      accountName: 'Ahsan Khan',
      accountNumber: '123456789012',
      ifsc: 'SBIN0001234',
    });
  });

  it('parses legacy comma-separated bank details', () => {
    expect(parseBankDetails('9876543210, hdfc0000123, Ravi Kumar')).toEqual({
      accountName: 'Ravi Kumar',
      accountNumber: '9876543210',
      ifsc: 'HDFC0000123',
    });
  });

  it('validates account holder name, numeric account number and IFSC format', () => {
    expect(validateBankDetails({ accountName: 'Ahsan Khan', accountNumber: '123456789012', ifsc: 'SBIN0001234' })).toBeNull();
    expect(validateBankDetails({ accountName: '', accountNumber: '123456789012', ifsc: 'SBIN0001234' })).toMatch(/holder name/i);
    expect(validateBankDetails({ accountName: 'Ahsan Khan', accountNumber: '123', ifsc: 'SBIN0001234' })).toMatch(/account number/i);
    expect(validateBankDetails({ accountName: 'Ahsan Khan', accountNumber: '123456789012', ifsc: 'BADIFSC' })).toMatch(/IFSC/i);
  });
});
