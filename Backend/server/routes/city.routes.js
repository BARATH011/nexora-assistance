module.exports = function (app) {
  const controller = require("../controllers/city.controller");
  const express = require("express");
  const router = express.Router();

  router.get("/", controller.getAllCity);
  router.get("/:id", controller.getCityById);
  router.post("/add", controller.addCity);
  router.post("/update/:id", controller.updateCity);

  app.use("/api/city", router);
};
