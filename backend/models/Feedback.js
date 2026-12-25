const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 80, default: "Anonymous" },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 160,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    category: {
      type: String,
      enum: ["Suggestion", "Bug report", "General"],
      default: "General",
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
    emailStatus: {
      type: String,
      enum: ["sent", "not_configured", "failed"],
      default: "not_configured",
    },
    status: { type: String, enum: ["new", "reviewed"], default: "new" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Feedback", feedbackSchema);
