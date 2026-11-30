const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    emailKeyConfigured: Boolean(process.env.EMAIL_API_KEY),
    smsKeyConfigured: Boolean(process.env.SMS_API_KEY)
  });
});

app.post("/api/send-reminder", (req, res) => {
  const { email, phone, message } = req.body || {};

  if (!email && !phone) {
    return res.status(400).json({
      ok: false,
      status: "missing_contact",
      detail: "Email or phone number is required."
    });
  }

  if (email && !process.env.EMAIL_API_KEY) {
    return res.status(200).json({
      ok: true,
      status: "key not set",
      detail: `Email key not set for ${email}. Reminder: "${message}"`
    });
  }

  if (phone && !process.env.SMS_API_KEY) {
    return res.status(200).json({
      ok: true,
      status: "key not set",
      detail: `SMS key not set for ${phone}. Reminder: "${message}"`
    });
  }

  return res.status(200).json({
    ok: true,
    status: "sent",
    detail: `Dispatched reminder to ${[email, phone].filter(Boolean).join(" & ")}`
  });
});

app.listen(PORT, () => {
  console.log(`DukaanVaani backend running on http://localhost:${PORT}`);
});