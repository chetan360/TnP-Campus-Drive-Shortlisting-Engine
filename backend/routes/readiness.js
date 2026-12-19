const express = require("express");
const { renderReadinessPage, evaluateReadiness } = require("../controllers/readinessController");

const router = express.Router();

router.get("/", renderReadinessPage);
router.post("/evaluate", evaluateReadiness);

module.exports = router;
