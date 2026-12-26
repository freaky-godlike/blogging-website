const { Router } = require("express");

const authMiddleware = require("../middleware/authMiddleware");
const {
  createPost,
  getPosts,
  getPost,
  getCategoryPosts,
  getUserPosts,
  editPost,
  deletePost,
} = require("../controllers/postControllers");

const router = Router();

// GET ROUTES
router.get("/", getPosts);
router.get("/:id", getPost);
router.get("/categories/:category", getCategoryPosts);
router.get("/users/:id", getUserPosts);

// POST ROUTES
router.post("/create-post", authMiddleware, createPost);

// PATCH ROUTES
router.patch("/:id", authMiddleware, editPost);

// DELETE ROUTES
router.delete("/:id", authMiddleware, deletePost);

module.exports = router;
