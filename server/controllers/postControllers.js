const fs = require("fs");
const path = require("path");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const { v4: uuid } = require("uuid");

const User = require("../models/userModel");
const Post = require("../models/postModel");
const HttpError = require("../models/errorModel");

// ========== CREATE A NEW POST ==========
// POST: /api/create-post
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
const editPost = async (req, res, next) => {
  try {
    let updatedPost;

    const postId = req.params.id;
    const { title, category, description } = req.body;

    // ReactQuill has a paragraph opening and closing tag with a break tag in between so there are 11 characters in there already
    if (!title || !category || description.length < 12) {
      return next(new HttpError("Fill in all fields.", 422));
    }

    // get old post from database
    const oldPost = await Post.findById(postId);

    if (req.user.id === oldPost.creator.toString()) {
      if (!req.files) {
        updatedPost = await Post.findByIdAndUpdate(
          postId,
          { title, category, description },
          { new: true },
        );
      } else {
        // delete old thumbnail from uploads
        fs.unlink(path.join(__dirname, "..", "uploads/posts", oldPost.thumbnail), async (error) => {
          if (error) {
            return next(new HttpError(error));
          }
        });

        // upload new thumbnail
        const { thumbnail } = req.files;

        // check thumbnail file size
        if (thumbnail.size > 2000000) {
          return next(new HttpError("Thumbnail too big, it should be less than 2MB.", 422));
        }

        let fileName = thumbnail.name;
        let splittedFileName = fileName.split(".");
        let newFileName =
          splittedFileName[0] + uuid() + "." + splittedFileName[splittedFileName.length - 1];

        thumbnail.mv(path.join(__dirname, "..", "uploads/posts", newFileName), (error) => {
          if (error) {
            return next(new HttpError(error));
          }
        });

        updatedPost = await Post.findByIdAndUpdate(
          postId,
          { title, category, description, thumbnail: newFileName },
          { new: true },
        );
      }

      if (!updatedPost) {
        return next(new HttpError("Couldn't update the post.", 400));
      }

      res.status(200).json(updatedPost);
    } else {
      return next(new HttpError("Unauthorized to edit this post!", 403));
    }
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== DELETE POST ==========
// DELETE: /api/posts/:id
// PROTECTED ROUTE
const deletePost = async (req, res, next) => {
  try {
    const postId = req.params.id;

    if (!postId) {
      return next(new HttpError("Post unavailable.", 400));
    }

    const post = await Post.findById(postId);
    const fileName = post?.thumbnail;

    if (req.user.id === post.creator.toString()) {
      // delete thumbail from the uploads folder
      fs.unlink(path.join(__dirname, "..", "uploads/posts", fileName), async (error) => {
        if (error) {
          return next(new HttpError(error));
        } else {
          await Post.findByIdAndDelete(postId);

          // find user and reduce post count by 1
          const currentUser = await User.findById(req.user.id);
          const userPostCount = currentUser?.posts - 1;
          await User.findByIdAndUpdate(req.user.id, { posts: userPostCount });
        }

        res.json(`Post ${postId} deleted.`);
      });
    } else {
      return next(new HttpError("Post couldn't be deleted.", 403));
    }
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
