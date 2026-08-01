/**
 * Email sending via SMTP (nodemailer).
 * Credentials are read from environment variables:
 *   MILO_SMTP_HOST  — default: smtp.gmail.com
 *   MILO_SMTP_PORT  — default: 587
 *   MILO_SMTP_USER  — sender address / login
 *   MILO_SMTP_PASS  — app password or SMTP password
 *   MILO_SMTP_FROM  — display name + address (default: MILO_SMTP_USER)
 */

import nodemailer from "nodemailer";

function getConfig() {
  const user = process.env.MILO_SMTP_USER;
  const pass = process.env.MILO_SMTP_PASS;
  if (!user || !pass) {
    throw new Error(
      "Email not configured. Set MILO_SMTP_USER and MILO_SMTP_PASS environment variables " +
      "(use an app password for Gmail). See docs/runbook.md."
    );
  }
  return {
    host: process.env.MILO_SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.MILO_SMTP_PORT || "587", 10),
    secure: false,
    auth: { user, pass },
    from: process.env.MILO_SMTP_FROM || user,
  };
}

/**
 * Send an email.
 * @param {{ to: string, subject: string, body: string, html?: string }} params
 * @returns {{ messageId: string, accepted: string[] }}
 */
export async function sendEmail({ to, subject, body, html }) {
  const cfg = getConfig();
  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.auth,
  });

  const info = await transporter.sendMail({
    from: cfg.from,
    to,
    subject,
    text: body,
    ...(html ? { html } : {}),
  });

  return {
    messageId: info.messageId,
    accepted: info.accepted,
  };
}

/** Check if email is configured (credentials present). */
export function isEmailConfigured() {
  return !!(process.env.MILO_SMTP_USER && process.env.MILO_SMTP_PASS);
}
