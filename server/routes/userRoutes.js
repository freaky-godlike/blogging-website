const { Router } = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const {
  registerUser,
  loginUser,
  getUser,
  changeAvatar,
  editUser,
  getAuthors,
} = require("../controllers/userControllers");

const router = Router();

// GET ROUTES
router.get("/", getAuthors);
router.get("/:id", getUser);

// POST ROUTES
router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/change-avatar", authMiddleware, changeAvatar);

// PATCH ROUTES
router.patch("/edit-user", authMiddleware, editUser);

module.exports = router;
