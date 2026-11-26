import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

// A creator whose wallet holds $12.00, of which $5.00 came from referral
// commission. Referral commission is credited into the balance itself, so the
// Withdraw page must never present the two as a sum.
const PROFILE = {
  id: "user-1",
  balance: 12,
  referral_earnings: 5,
  paid_total: 3,
};

vi.mock("../routes/_authenticated/route", () => ({
  useProfile: () => ({ data: PROFILE }),
}));

vi.mock("@/components/EarningPercent", () => ({
  EarningShareNotice: () => null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }),
      }),
    }),
    rpc: () => Promise.resolve({ data: null, error: null }),
  },
}));

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const mod = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...mod,
    Link: ({ children, ...rest }: { children?: React.ReactNode; to?: string }) => (
      <a href={rest.to}>{children}</a>
    ),
  };
});

import { Earnings } from "../routes/_authenticated/earnings";

function renderWithdraw() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <Earnings />
    </QueryClientProvider>,
  );
}

afterEach(cleanup);

describe("withdraw available balance", () => {
  it("shows the wallet balance alone, without adding referral earnings on top", async () => {
    renderWithdraw();
    await waitFor(() => expect(screen.getByText("Available")).toBeInTheDocument());

    expect(screen.getAllByText("$12.00").length).toBeGreaterThan(0);
    expect(screen.queryByText("+ $5.00")).toBeNull();
    expect(screen.queryByText(/17\.00/)).toBeNull();
  });

  it("offers to withdraw exactly the balance, not balance plus referral earnings", async () => {
    renderWithdraw();
    const withdrawAll = await screen.findByRole("button", { name: /Withdraw All/i });
    expect(withdrawAll).toHaveTextContent("Withdraw All ($12.00)");
    expect(withdrawAll).not.toHaveTextContent("$17.00");
  });
});
