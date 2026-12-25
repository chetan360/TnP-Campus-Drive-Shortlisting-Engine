const express = require("express");
const mongoose = require("mongoose");
const Student = require("../models/Student");
const { isCoordinator } = require("../middleware");
const router = express.Router();

router.get("/", isCoordinator, async (req, res, next) => {
  try {
    const page = Math.max(1, Math.min(10000, Number.parseInt(req.query.page, 10) || 1));
    const search = String(req.query.search || "").trim().slice(0, 100);
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const filter = search ? { $or: [{ name: { $regex: escaped, $options: "i" } }, { rollNo: { $regex: escaped, $options: "i" } }] } : {};
    const [students, total] = await Promise.all([
      Student.find(filter).select("name rollNo branch tenthPercentage twelfthPercentage ugCgpa pgCgpa activeBacklogs appliedDrives").sort({ name: 1, _id: 1 }).skip((page - 1) * 10).limit(10).lean(),
      Student.countDocuments(filter),
    ]);
    res.set("Cache-Control", "no-store").json({ students, total, page, limit: 10 });
  } catch (error) { next(error); }
});

router.patch("/:id", isCoordinator, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid student ID." });
    const name = String(req.body.name || "").trim();
    const branch = String(req.body.branch || "").trim();
    if (!name || name.length > 80 || !branch || branch.length > 100) return res.status(400).json({ message: "Name and branch are required." });
    const student = await Student.findByIdAndUpdate(req.params.id, { name, branch }, { new: true, runValidators: true }).select("name rollNo branch");
    if (!student) return res.status(404).json({ message: "Student not found." });
    return res.json({ student });
  } catch (error) { next(error); }
});
router.delete("/:id", isCoordinator, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid student ID." });
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ message: "Student not found." });
    return res.json({ message: "Student profile deleted. Their login account was not deleted." });
  } catch (error) { return next(error); }
});
module.exports = router;
