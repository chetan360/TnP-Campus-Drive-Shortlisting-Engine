const mongoose = require("mongoose");
require("dotenv").config();
const Company = require("./models/Company");
const Student = require("./models/Student");

async function seedDatabase() {
  const uri = process.env.SEED_DB_URL;
  if (!uri) throw new Error("Set SEED_DB_URL explicitly to a dedicated demo database. Existing records are never cleared.");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const roles = ["Software Engineer", "Frontend Developer", "Data Analyst", "Cloud Engineer", "QA Engineer"];
    const branches = ["MCA", "Computer Engineering", "Information Technology", "E&TC", "Mechanical"];
    const drives = [];
    for (let i = 1; i <= 25; i++) {
      const key = `campusflow-demo-drive-${i}`;
      const drive = await Company.findOneAndUpdate({ demoKey: key }, { $setOnInsert: {
        demoKey: key, name: `Demo Company ${String(i).padStart(2, "0")}`, role: roles[(i - 1) % roles.length],
        package: `${4 + i % 9} LPA`, description: "Sample placement drive for demonstration only.",
        deadline: new Date(Date.now() + (i + 10) * 86400000),
        criteria: { minTenthPercentage: 60, minTwelfthPercentage: 60, minUgCgpa: 6.5, minPgCgpa: 6.5, maxBacklogs: i % 2 },
      } }, { upsert: true, new: true, runValidators: true });
      drives.push(drive._id);
    }
    for (let i = 1; i <= 55; i++) {
      const key = `campusflow-demo-student-${i}`;
      await Student.updateOne({ demoKey: key }, { $setOnInsert: {
        demoKey: key, name: `Demo Student ${String(i).padStart(2, "0")}`, rollNo: `DEMO-CF-${String(i).padStart(3, "0")}`,
        branch: branches[(i - 1) % branches.length], tenthPercentage: 65 + i % 30, twelfthPercentage: 63 + i % 30,
        ugCgpa: 6.5 + (i % 25) / 10, pgCgpa: 6.5 + (i % 25) / 10,
        resumeLink: "https://example.com/demo-resume", activeBacklogs: i % 3 === 0 ? 1 : 0,
        appliedDrives: [drives[(i - 1) % drives.length], drives[i % drives.length]],
      } }, { upsert: true, runValidators: true });
    }
    console.log("Demo dataset ready: 25 drives and 55 students. Existing data was not deleted.");
  } finally { await mongoose.disconnect(); }
}
if (require.main === module) seedDatabase().catch((error) => { console.error("Seeding failed:", error.message); process.exitCode = 1; });
module.exports = seedDatabase;
