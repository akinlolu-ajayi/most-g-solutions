// Serves the website (./public) and sends contact-form messages to your inbox.
const express = require("express");
const path = require("path");
const nodemailer = require("nodemailer");
const rateLimit = require("express-rate-limit");

const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_TO, MAIL_FROM } = process.env;

const transporter = nodemailer.createTransport({
  host: SMTP_HOST,
  port: Number(SMTP_PORT || 465),
  secure: Number(SMTP_PORT || 465) === 465, // true for 465, false for 587
  auth: { user: SMTP_USER, pass: SMTP_PASS },
});

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (s) => String(s || "").replace(/[\r\n]+/g, " ").trim();

app.post("/api/contact", limiter, async (req, res) => {
  const { name, email, subject, website } = req.body || {};
  if (website) return res.json({ ok: true }); // honeypot: bots fill this hidden field
  const n = clean(name), e = clean(email), s = clean(subject);
  if (!n || !s || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) || n.length > 100 || s.length > 200) {
    return res.status(400).json({ ok: false, error: "Please fill in all three fields with a valid email." });
  }
  try {
    await transporter.sendMail({
      from: MAIL_FROM || SMTP_USER,
      to: MAIL_TO,
      replyTo: `"${n.replace(/"/g, "")}" <${e}>`,
      subject: `Website enquiry: ${s}`,
      text: `Name: ${n}\nEmail: ${e}\nSubject: ${s}`,
      html: `<p><b>Name:</b> ${esc(n)}</p><p><b>Email:</b> ${esc(e)}</p><p><b>Subject:</b> ${esc(s)}</p>`,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error("Mail error:", err.message);
    res.status(500).json({ ok: false, error: "We couldn't send your message. Please try again shortly." });
  }
});

app.listen(3000, () => console.log("Most G Solutions site running on port 3000"));
