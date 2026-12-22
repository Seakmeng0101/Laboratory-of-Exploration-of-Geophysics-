
// utils/email.util.ts
// No Nodemailer needed (Node 18+).
// .env: RESEND_API_KEY, MAIL_FROM, ADMIN_EMAIL, FRONTEND_URL

async function send(
  to: string,
  subject: string,
  html: string,
  replyTo?: string
) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to,
      subject,
      html,
      reply_to: replyTo,
    }),
  });

  if (!res.ok) {
    throw new Error(`Resend ${res.status}: ${await res.text()}`);
  }
}

// Stops visitors injecting HTML into your inbox
const esc = (value: string) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// OTP Email
export async function sendOtpEmail(email: string, otp: string) {
  await send(
    email,
    'Your OTP Code',
    `
      <h2>Your OTP Code</h2>
      <p>Use this code to login. It expires in 5 minutes.</p>
      <h1 style="letter-spacing: 8px;">${otp}</h1>
      <p>If you did not request this, ignore this email.</p>
    `
  );
}

// Password Reset Email
export async function sendResetEmail(email: string, token: string) {
  const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${encodeURIComponent(token)}`;

  await send(email, 'Reset your password', `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: auto;">
      <h2>Reset Your Password</h2>
      <p>Click the button below to open the Reset Password form.</p>

      <a href="${resetUrl}"
         style="display:inline-block;padding:12px 24px;background-color:#60a5fa;color:white;text-decoration:none;border-radius:8px;font-weight:bold;">
        Reset Password
      </a>

      <p>This link expires in 1 hour.</p>
      <p>If you did not request this, please ignore this email.</p>
    </div>
  `);
}
// Contact Email
export async function sendContactEmail(
  name: string,
  email: string,
  subject: string,
  message: string
) {
  await send(
    process.env.ADMIN_EMAIL!,
    `New Client Inquiry: ${subject}`,
    `
      <h2>You have a new message from a potential client</h2>
      <p><strong>Name:</strong> ${esc(name)}</p>
      <p><strong>Email:</strong> ${esc(email)}</p>
      <p><strong>Subject:</strong> ${esc(subject)}</p>
      <p><strong>Message:</strong></p>
      <p style="white-space: pre-wrap;">${esc(message)}</p>
    `,
    email
  );
}
