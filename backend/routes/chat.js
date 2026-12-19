const express = require("express");
const { askZeroTwo } = require("../services/zeroTwoService");

const router = express.Router();

router.post("/ask", async (req, res, next) => {
  try {
    const result = await askZeroTwo(req.body?.message, req.body?.history);
    return res.json(result);
  } catch (error) {
    if (/question|AI_API_KEY|AI_PROVIDER|Database connection/.test(error.message)) {
      return res.status(400).json({ error: error.message });
    }
    return next(error);
  }
});

module.exports = router;
