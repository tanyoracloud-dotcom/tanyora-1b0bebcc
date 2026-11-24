import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ update: vi.fn(), remove: vi.fn(), eq: vi.fn() }));
const message = { id: "message-1", email: "sender@example.com", name: "Sender", message: "Please help with my account", created_at: "2026-11-24T02:00:00Z", status: "new", topic: "general", sender_id: null };
vi.mock("@/lib/contact", () => ({
  topicLabel: () => "General question",
  contactTable: () => ({
    select: () => ({ order: () => ({ range: () => Promise.resolve({ data: [message] }) }) }),
    update: mocks.update, delete: mocks.remove,
  }),
}));
import { MessagesTab, gmailReplyUrl } from "./AdminMessages";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.eq.mockResolvedValue({ error: null });
  mocks.update.mockReturnValue({ eq: mocks.eq });
  mocks.remove.mockReturnValue({ eq: mocks.eq });
});
afterEach(cleanup);
async function openMessages() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MessagesTab /></QueryClientProvider>);
  await screen.findByRole("link", { name: "Reply by email" });
}
describe("admin message retention", () => {
  it("addresses the Gmail draft to the sender and quotes their original message", () => {
    const url = new URL(gmailReplyUrl(message));
    expect(url.origin).toBe("https://mail.google.com");
    expect(url.searchParams.get("to")).toBe("sender@example.com");
    expect(url.searchParams.get("body")).toContain("> Please help with my account");
    expect(url.searchParams.get("view")).toBe("cm");
  });
  it("does not change status or delete when opening a reply", async () => {
    await openMessages();
    fireEvent.click(screen.getByRole("link", { name: "Reply by email" }));
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("closes by changing status only, without deleting history", async () => {
    await openMessages();
    fireEvent.click(screen.getByRole("button", { name: /^Close$/ }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({ status: "closed" }));
    expect(mocks.eq).toHaveBeenCalledWith("id", "message-1");
    expect(mocks.remove).not.toHaveBeenCalled();
  });
  it("deletes only after explicit confirmation, never after cancellation", async () => {
    await openMessages();
    fireEvent.click(screen.getByRole("button", { name: /^Delete$/ }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Delete$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Delete message" }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledOnce());
    expect(mocks.eq).toHaveBeenCalledWith("id", "message-1");
  });
});