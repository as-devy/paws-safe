"use server";

import { z } from "zod";
import { sendMail } from "@/lib/mailer";
import { limitByIp, tooManyAttempts } from "@/lib/rate-limit";

const ContactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100),
  email: z.string().trim().email("Please enter a valid email.").max(200),
  topic: z.string().trim().max(50).optional(),
  message: z.string().trim().min(5, "Please write a longer message.").max(5000),
});

export type ContactResult = { ok: true } | { ok: false; message: string };

export async function sendContactMessage(formData: FormData): Promise<ContactResult> {
  // Hidden honeypot field: bots fill it, people do not.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { ok: true };
  }

  const parsed = ContactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    topic: formData.get("topic") ?? undefined,
    message: formData.get("message"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the form." };
  }

  // Every accepted message sends real mail, so keep the tap small.
  const limit = await limitByIp("contact", 3, 60 * 60);
  if (!limit.ok) {
    return { ok: false, message: tooManyAttempts(limit.retryAfterSeconds) };
  }

  const { name, email, topic, message } = parsed.data;
  const to = process.env.CONTACT_TO ?? process.env.SMTP_USER;
  if (!to) {
    return { ok: false, message: "Email service is not configured." };
  }

  return sendMail({
    to,
    replyTo: email,
    subject: `[Paws Safe contact] ${topic || "general"} from ${name}`,
    text: `From: ${name} <${email}>\nTopic: ${topic || "general"}\n\n${message}\n`,
  });
}
