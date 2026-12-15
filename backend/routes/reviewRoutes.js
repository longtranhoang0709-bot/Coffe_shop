"use strict";
const router = require("express").Router();
const controller = require("../controllers/reviewController");
const auth = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");
const wrap = (fn) => (req, res, next) =>
  Promise.resolve()
    .then(() => fn(req, res))
    .catch(next);
router.get("/", wrap(controller.list));
router.get(
  "/eligible",
  auth,
  allowRoles("CUSTOMER"),
  wrap(controller.eligible),
);
router.post("/", auth, allowRoles("CUSTOMER"), wrap(controller.create));
module.exports = router;
