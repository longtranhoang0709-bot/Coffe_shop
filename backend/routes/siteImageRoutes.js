const express = require("express");
const authMiddleware = require("../middlewares/authMiddleware");
const allowRoles = require("../middlewares/roleMiddleware");
const upload = require("../middlewares/siteImageUploadMiddleware");
const controller = require("../controllers/siteImageController");

const router = express.Router();
const admin = [authMiddleware, allowRoles("ADMIN")];

router.get("/", controller.listPublic);
router.post("/:viTri", ...admin, upload, controller.upload);
router.patch("/:viTri", ...admin, controller.updateAlt);
router.delete("/:viTri", ...admin, controller.reset);
module.exports = router;
