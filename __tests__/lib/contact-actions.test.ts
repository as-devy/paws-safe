/**
 * @jest-environment node
 */
const sendMail = jest.fn();

jest.mock("@/lib/mailer", () => ({
  sendMail: (...a: unknown[]) => sendMail(...a),
}));

import { sendContactMessage } from "@/lib/contact-actions";

const ENV_KEYS = ["CONTACT_TO", "SMTP_USER"] as const;
const saved: Record<string, string | undefined> = {};

function form(overrides: Record<string, string> = {}) {
  const data = new FormData();
  const base: Record<string, string> = {
    name: "Sara",
    email: "sara@example.com",
    topic: "adoption",
    message: "I would like to adopt a dog.",
    ...overrides,
  };
  for (const [k, v] of Object.entries(base)) data.set(k, v);
  return data;
}

beforeEach(() => {
  jest.clearAllMocks();
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  sendMail.mockResolvedValue({ ok: true });
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe("sendContactMessage", () => {
  it("silently accepts a submission that fills the honeypot", async () => {
    const result = await sendContactMessage(form({ website: "http://spam.example" }));
    expect(result).toEqual({ ok: true });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("rejects an invalid email", async () => {
    const result = await sendContactMessage(form({ email: "not-an-email" }));
    expect(result).toEqual({ ok: false, message: "Please enter a valid email." });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("rejects a message that is too short", async () => {
    const result = await sendContactMessage(form({ message: "hi" }));
    expect(result).toEqual({ ok: false, message: "Please write a longer message." });
  });

  it("requires a name", async () => {
    const result = await sendContactMessage(form({ name: "  " }));
    expect(result).toEqual({ ok: false, message: "Please enter your name." });
  });

  it("reports an unconfigured mailbox", async () => {
    const result = await sendContactMessage(form());
    expect(result).toEqual({
      ok: false,
      message: "Email service is not configured.",
    });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("sends to CONTACT_TO with the visitor as reply-to", async () => {
    process.env.CONTACT_TO = "team@example.com";
    process.env.SMTP_USER = "mailer@example.com";

    const result = await sendContactMessage(form());

    expect(result).toEqual({ ok: true });
    expect(sendMail).toHaveBeenCalledWith({
      to: "team@example.com",
      replyTo: "sara@example.com",
      subject: "[Paws Safe contact] adoption from Sara",
      text: "From: Sara <sara@example.com>\nTopic: adoption\n\nI would like to adopt a dog.\n",
    });
  });

  it("falls back to SMTP_USER as the recipient and labels a missing topic as general", async () => {
    process.env.SMTP_USER = "mailer@example.com";
    const data = form();
    data.delete("topic");

    await sendContactMessage(data);

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "mailer@example.com",
        subject: "[Paws Safe contact] general from Sara",
      }),
    );
  });

  it("passes the mailer's failure through to the form", async () => {
    process.env.CONTACT_TO = "team@example.com";
    sendMail.mockResolvedValue({ ok: false, message: "Could not send your message." });

    const result = await sendContactMessage(form());

    expect(result).toEqual({ ok: false, message: "Could not send your message." });
  });
});
