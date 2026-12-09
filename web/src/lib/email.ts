import "server-only";

/** Sends a transactional email through Resend. Returns false when email is not configured or fails. */
export async function sendEmail(msg: { to: string; subject: string; text: string }): Promise<boolean> {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: EMAIL_FROM, to: [msg.to], subject: msg.subject, text: msg.text }),
  });
  return res.ok;
}
