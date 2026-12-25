require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/user");

async function createTpo() {
  const password = process.env.TPO_INITIAL_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set TPO_INITIAL_PASSWORD to the initial password (at least 8 characters).");
  if (!process.env.DB_URL) throw new Error("DB_URL is required.");
  await mongoose.connect(process.env.DB_URL, { serverSelectionTimeoutMS: 10000 });
  try {
    if (await User.exists({ role: "tpo" })) throw new Error("A TPO account already exists; no account was changed.");
    const migrationId = String(process.env.TPO_MIGRATE_EXISTING_USER_ID || "").trim();
    if (migrationId) {
      if (!mongoose.isValidObjectId(migrationId)) throw new Error("TPO_MIGRATE_EXISTING_USER_ID must be a MongoDB ObjectId.");
      const existing = await User.findById(migrationId);
      if (!existing || String(existing.email).trim().toLowerCase() !== "chetan.mankar26@pccoepune.org") {
        throw new Error("The specified account was not found with the requested TPO email. No account was changed.");
      }
      if (await User.exists({ username: /^chetan360$/i, _id: { $ne: existing._id } })) throw new Error("The requested username belongs to another account. No account was changed.");
      existing.username = "chetan360";
      existing.fullName = "Chetan Mankar";
      existing.email = "chetan.mankar26@pccoepune.org";
      existing.role = "tpo";
      existing.setPassword(password);
      await existing.save();
      console.log("Existing account migrated to TPO. Its database ID was preserved.");
      return;
    }
    const conflict = await User.findOne({ $or: [{ username: /^chetan360$/i }, { email: /^chetan\.mankar26@pccoepune\.org$/i }] });
    if (conflict) throw new Error("The requested username or email already belongs to an existing account. No account was changed; see README for explicit migration.");
    const tpo = new User({ username: "chetan360", fullName: "Chetan Mankar", email: "chetan.mankar26@pccoepune.org", role: "tpo" });
    tpo.setPassword(password);
    await tpo.save();
    console.log("TPO account created. Sign in with your username or email and change the initial password through a secure administrative process.");
  } finally { await mongoose.disconnect(); }
}
if (require.main === module) createTpo().catch((error) => { console.error("TPO setup failed:", error.message); process.exitCode = 1; });
module.exports = createTpo;
