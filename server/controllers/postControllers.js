const fs = require("fs");
const path = require("path");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const { v4: uuid } = require("uuid");

const User = require("../models/userModel");
const Post = require("../models/postModel");
const HttpError = require("../models/errorModel");

// ========== CREATE A NEW POST ==========
// POST: /api/posts
// PROTECTED ROUTE
const createPost = async (req, res, next) => {
  try {
    const { title, category, description } = req.body;

    if (!title || !category || !description || !req.files) {
      return next(new HttpError("Fill in all fields and choose a thumbnail.", 422));
    }

    const { thumbnail } = req.files;

    // check thumbnail file size
    if (thumbnail.size > 2000000) {
      return next(new HttpError("Thumbnail is too big, it should be less than 2MB.", 422));
    }

    let fileName = thumbnail.name;
    let splittedFileName = fileName.split(".");
    let newFileName =
      splittedFileName[0] + uuid() + "." + splittedFileName[splittedFileName.length - 1];

    thumbnail.mv(path.join(__dirname, "..", "/uploads/posts", newFileName), async (error) => {
      if (error) {
        return next(new HttpError(error));
      }

      const newPost = await Post.create({
        title,
        category,
        description,
        thumbnail: newFileName,
        creator: req.user.id,
      });

      if (!newPost) {
        return next(new HttpError("New post couldn't be created.", 422));
      }

      // find user and increase post count by one
      const currentUser = await User.findById(req.user.id);
      const postCount = currentUser.posts + 1;
      await User.findByIdAndUpdate(req.user.id, { posts: postCount });

      res.status(201).json(newPost);
    });
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== GET ALL POSTS ==========
// GET: /api/posts
// UNPROTECTED ROUTE
const getPosts = async (req, res, next) => {
  try {
    const allPosts = await Post.find().sort({ updatedAt: -1 });
    res.status(200).json(allPosts);
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== GET SINGLE POST ==========
// GET: /api/post/:id
// UNPROTECTED ROUTE
const getPost = async (req, res, next) => {
  try {
    const postId = req.params.id;
    const post = await Post.findById(postId);

    if (!post) {
      return next(new HttpError("Post not found.", 404));
    }

    res.status(200).json(post);
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== GET POSTS BY CATEGORY ==========
// GET: /api/posts/categories/:category
// UNPROTECTED ROUTE
const getCategoryPosts = async (req, res, next) => {
  try {
    const { category } = req.params;
    const categoryPosts = await Post.find({ category }).sort({ createdAt: -1 });
    res.status(200).json(categoryPosts);
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== GET USERS / AUTHORS POSTS ==========
// GET: /api/posts/users/:id
// UNPROTECTED ROUTE
const getUserPosts = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userPosts = await Post.find({ creator: id }).sort({ createdAt: -1 });
    res.status(200).json(userPosts);
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== EDIT POST ==========
// PATCH: /api/posts/:id
// PROTECTED ROUTE
const editPost = (req, res, next) => {
  try {
    console.log("Edit a post.");
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== DELETE POST ==========
// DELETE: /api/posts/:id
// PROTECTED ROUTE
const deletePost = (req, res, next) => {
  try {
    console.log("Delete a post.");
  } catch (error) {
    return next(new HttpError(error));
  }
};

module.exports = {
  createPost,
  getPosts,
  getPost,
  getCategoryPosts,
  getUserPosts,
  editPost,
  deletePost,
};
