import nodemailer from "nodemailer";

const createTransporter = () => {
  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });
};

export const sendOtpEmail = async (toEmail, otp) => {
  const transporter = createTransporter();

  await transporter.sendMail({
    from: `"SpareParts App" <${process.env.GMAIL_USER}>`,
    to: toEmail,
    subject: "Your Password Reset OTP",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #1E3A5F; margin-bottom: 8px;">Password Reset</h2>
        <p style="color: #4B5563; margin-bottom: 24px;">Use the OTP below to reset your SpareParts account password. It expires in <strong>10 minutes</strong>.</p>
        <div style="background: #F3F4F6; border-radius: 8px; padding: 20px; text-align: center; letter-spacing: 12px; font-size: 32px; font-weight: bold; color: #1E3A5F;">
          ${otp}
        </div>
        <p style="color: #9CA3AF; font-size: 13px; margin-top: 24px;">If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });
};
