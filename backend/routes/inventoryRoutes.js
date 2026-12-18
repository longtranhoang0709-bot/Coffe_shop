"use strict";
const express = require("express");
const auth = require("../middlewares/authMiddleware");
const roles = require("../middlewares/roleMiddleware");
const c = require("../controllers/inventoryController");
const fresh = require("../controllers/freshCoffeeController");
const r = express.Router();
r.use(auth, roles("ADMIN", "STAFF"));
r.get("/fresh", fresh.list);
r.post("/fresh", fresh.create);
r.put("/fresh/:id", fresh.edit);
r.post("/fresh/:id/cancel", roles("ADMIN"), fresh.cancel);
r.get("/", c.list);
r.patch("/:id", c.patch); // ADMIN va STAFF da duoc xac thuc o r.use
module.exports = r;
