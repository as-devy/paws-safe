import "server-only";

import nodemailer from "nodemailer";

/**
 * SMTP mailer for the contact form and password help. Reads SMTP_USER /
 * SMTP_PASS (for Gmail, an app password) and optional SMTP_HOST / SMTP_PORT.
 * SMTP_FROM is the address mail is sent from when the SMTP login is not the
 * address we want in the From field (relays often issue their own login).
 * Returns a result instead of throwing so callers can show a real error.
 */
export function isMailerConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendMail(options: {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) {
    console.error("SMTP_USER / SMTP_PASS are not set; email not sent.");
    return { ok: false, message: "Email service is not configured." };
  }

  const from = process.env.SMTP_FROM?.trim() || user;
  const port = Number(process.env.SMTP_PORT ?? 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user, pass },
  });

  try {
    await transporter.sendMail({
      from: `Paws Safe <${from}>`,
      to: options.to,
      replyTo: options.replyTo,
      subject: options.subject,
      text: options.text,
    });
    return { ok: true };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { ok: false, message: "Could not send your message. Please try again later." };
  }
}
