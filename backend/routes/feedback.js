const express = require("express");
const Feedback = require("../models/Feedback");

const router = express.Router();
const requests = new Map();

function rateLimit(req, res, next) {
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const now = Date.now();
  const previous = requests.get(key);

  if (!previous || now - previous.windowStart >= 60_000) {
    requests.set(key, { windowStart: now, count: 1 });
    return next();
  }
  if (previous.count >= 5) {
    return res.status(429).json({ message: "Please wait a minute before sending more feedback." });
  }
  previous.count += 1;
  return next();
}

async function sendEmail(feedback) {
  const serviceId = process.env.EMAILJS_SERVICE_ID || process.env.SERVICE_ID;
  const templateId = process.env.EMAILJS_TEMPLATE_ID;
  const publicKey = process.env.EMAILJS_PUBLIC_KEY || process.env.EMAILJS_API_KEY;

  if (!serviceId || !templateId || !publicKey) return "not_configured";

  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: serviceId,
      template_id: templateId,
      user_id: publicKey,
      template_params: {
        name: feedback.name || "Anonymous",
        email: feedback.email || "Not provided",
        rating: feedback.rating,
        category: feedback.category,
        message: feedback.message,
        feedback_id: feedback._id.toString(),
        submitted_at: feedback.createdAt.toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kolkata",
        }),
      },
    }),
  });

  if (!response.ok) throw new Error(`EmailJS returned ${response.status}`);
  return "sent";
}

router.post("/", rateLimit, async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim();
    const category = String(req.body.category || "General").trim();
    const rating = Number(req.body.rating);
    const message = String(req.body.message || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Please choose a rating from 1 to 5." });
    }
    if (!message || message.length < 10) {
      return res.status(400).json({ message: "Feedback must be at least 10 characters." });
    }
    if (!["Suggestion", "Bug report", "General"].includes(category)) {
      return res.status(400).json({ message: "Please choose a valid feedback category." });
    }

    const feedback = await Feedback.create({ name: name || "Anonymous", email: email || undefined, category, rating, message });
    try {
      feedback.emailStatus = await sendEmail(feedback);
    } catch (error) {
      console.error("Feedback email delivery failed:", error.message);
      feedback.emailStatus = "failed";
    }
    await feedback.save();
    return res.status(201).json({ message: "Thanks for your feedback. It has been recorded." });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
