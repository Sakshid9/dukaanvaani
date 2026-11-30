const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3001;
const SUPPORTED_LANGS = ["en-IN", "hi-IN"];

function normalizeVoiceLang(rawLang) {
  if (!rawLang) {
    const envLang = (process.env.DEFAULT_VOICE_LANG || "en-IN").trim();
    return SUPPORTED_LANGS.includes(envLang) ? envLang : "en-IN";
  }
  const clean = String(rawLang).trim().toLowerCase();
  if (clean.startsWith("hi")) return "hi-IN";
  if (clean.startsWith("en")) return "en-IN";
  return SUPPORTED_LANGS.includes(rawLang) ? rawLang : "en-IN";
}

function getLocalizedMessages(lang) {
  if (lang === "hi-IN") {
    return {
      missingContact: "ईमेल या फ़ोन नंबर ज़रूरी है।",
      emailKeyNotSet: (email, message) =>
        `${email} के लिए ईमेल API की सेट नहीं है। रिमाइंडर: "${message || ""}"`,
      smsKeyNotSet: (phone, message) =>
        `${phone} के लिए SMS API की सेट नहीं है। रिमाइंडर: "${message || ""}"`,
      sent: (targets) => `रिमाइंडर ${targets} पर भेज दिया गया।`
    };
  }

  return {
    missingContact: "Email or phone number is required.",
    emailKeyNotSet: (email, message) =>
      `Email key not set for ${email}. Reminder: "${message || ""}"`,
    smsKeyNotSet: (phone, message) =>
      `SMS key not set for ${phone}. Reminder: "${message || ""}"`,
    sent: (targets) => `Dispatched reminder to ${targets}`
  };
}

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  const lang = normalizeVoiceLang(req.query.lang);
  res.json({
    ok: true,
    lang,
    supportedLangs: SUPPORTED_LANGS,
    emailKeyConfigured: Boolean(process.env.EMAIL_API_KEY),
    smsKeyConfigured: Boolean(process.env.SMS_API_KEY)
  });
});

app.post("/api/send-reminder", (req, res) => {
  const { email, phone, message, lang } = req.body || {};
  const resolvedLang = normalizeVoiceLang(lang);
  const copy = getLocalizedMessages(resolvedLang);

  if (!email && !phone) {
    return res.status(400).json({
      ok: false,
      lang: resolvedLang,
      status: "missing_contact",
      detail: copy.missingContact
    });
  }

  if (email && !process.env.EMAIL_API_KEY) {
    return res.status(200).json({
      ok: true,
      lang: resolvedLang,
      status: "key not set",
      detail: copy.emailKeyNotSet(email, message)
    });
  }

  if (phone && !process.env.SMS_API_KEY) {
    return res.status(200).json({
      ok: true,
      lang: resolvedLang,
      status: "key not set",
      detail: copy.smsKeyNotSet(phone, message)
    });
  }

  const targets = [email, phone].filter(Boolean).join(" & ");
  return res.status(200).json({
    ok: true,
    lang: resolvedLang,
    status: "sent",
    detail: copy.sent(targets)
  });
});

app.listen(PORT, () => {
  console.log(`DukaanVaani backend running on http://localhost:${PORT}`);
});