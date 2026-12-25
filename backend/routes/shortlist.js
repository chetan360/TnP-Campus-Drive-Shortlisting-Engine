const express = require("express");
const router = express.Router();
const {
  shortlistStudents,
  renderShortlistPage,
} = require("../controllers/shortlistController");
const { isCoordinator: isLoggedIn } = require("../middleware");

router.get("/", isLoggedIn, renderShortlistPage);

router.post("/", isLoggedIn, shortlistStudents);

module.exports = router;
