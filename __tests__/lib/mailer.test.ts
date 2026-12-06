/**
 * @jest-environment node
 */
const createTransport = jest.fn();

jest.mock("nodemailer", () => ({
  __esModule: true,
  default: { createTransport: (...a: unknown[]) => createTransport(...a) },
}));

import { isMailerConfigured, sendMail } from "@/lib/mailer";

const ENV_KEYS = ["SMTP_USER", "SMTP_PASS", "SMTP_HOST", "SMTP_PORT", "SMTP_FROM"] as const;
const saved: Record<string, string | undefined> = {};
let sendMailFn: jest.Mock;

beforeEach(() => {
  for (const key of ENV_KEYS) {
    saved[key] = process.env[key];
    delete process.env[key];
  }
  jest.spyOn(console, "error").mockImplementation(() => {});
  sendMailFn = jest.fn().mockResolvedValue({ messageId: "1" });
  createTransport.mockReset();
  createTransport.mockReturnValue({ sendMail: sendMailFn });
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
  jest.restoreAllMocks();
});

const message = {
  to: "owner@example.com",
  replyTo: "visitor@example.com",
  subject: "[Paws Safe contact] general from Sara",
  text: "Hello",
};

describe("isMailerConfigured", () => {
  it("is false without SMTP credentials", () => {
    expect(isMailerConfigured()).toBe(false);
  });

  it("is true when user and password are set", () => {
    process.env.SMTP_USER = "mailer@example.com";
    process.env.SMTP_PASS = "app-password";
    expect(isMailerConfigured()).toBe(true);
  });
});

describe("sendMail", () => {
  it("does not build a transporter when credentials are missing", async () => {
    const result = await sendMail(message);
    expect(result).toEqual({
      ok: false,
      message: "Email service is not configured.",
    });
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("sends through Gmail on port 465 with implicit TLS by default", async () => {
    process.env.SMTP_USER = "mailer@example.com";
    process.env.SMTP_PASS = "app-password";

    const result = await sendMail(message);

    expect(result).toEqual({ ok: true });
    expect(createTransport).toHaveBeenCalledWith({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: "mailer@example.com", pass: "app-password" },
    });
    expect(sendMailFn).toHaveBeenCalledWith({
      from: "Paws Safe <mailer@example.com>",
      to: "owner@example.com",
      replyTo: "visitor@example.com",
      subject: message.subject,
      text: "Hello",
    });
  });

  it("uses STARTTLS on a custom host and port", async () => {
    process.env.SMTP_USER = "mailer@example.com";
    process.env.SMTP_PASS = "app-password";
    process.env.SMTP_HOST = "smtp.example.com";
    process.env.SMTP_PORT = "587";

    await sendMail(message);

    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({ host: "smtp.example.com", port: 587, secure: false }),
    );
  });

  it("returns a friendly error when the provider rejects the message", async () => {
    process.env.SMTP_USER = "mailer@example.com";
    process.env.SMTP_PASS = "app-password";
    sendMailFn.mockRejectedValue(new Error("535 auth failed"));

    const result = await sendMail(message);

    expect(result).toEqual({
      ok: false,
      message: "Could not send your message. Please try again later.",
    });
  });
});

describe("sender address", () => {
  beforeEach(() => {
    process.env.SMTP_USER = "relay-login@smtp-brevo.com";
    process.env.SMTP_PASS = "key";
  });

  it("falls back to the SMTP login when SMTP_FROM is not set", async () => {
    await sendMail(message);
    expect(sendMailFn.mock.calls[0][0].from).toBe("Paws Safe <relay-login@smtp-brevo.com>");
  });

  it("uses SMTP_FROM for the From header when it is set", async () => {
    process.env.SMTP_FROM = "omarelbedwehi@gmail.com";
    await sendMail(message);
    expect(sendMailFn.mock.calls[0][0].from).toBe("Paws Safe <omarelbedwehi@gmail.com>");
    expect(sendMailFn.mock.calls[0][0].auth).toBeUndefined();
  });

  it("still authenticates with the SMTP login, not the From address", async () => {
    process.env.SMTP_FROM = "omarelbedwehi@gmail.com";
    await sendMail(message);
    expect(createTransport.mock.calls[0][0].auth).toEqual({
      user: "relay-login@smtp-brevo.com",
      pass: "key",
    });
  });
});
