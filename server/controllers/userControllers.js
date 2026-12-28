const fs = require("fs");
const path = require("path");
const argon2 = require("argon2");
const jwt = require("jsonwebtoken");
const { v4: uuid } = require("uuid");

const HttpError = require("../models/errorModel");
const User = require("../models/userModel");

// ========== REGISTER A NEW USER ==========
// POST: /api/users/register
// UNPROTECTED ROUTE
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    if (!name || !email || !password) {
      return next(new HttpError("Fill in all fields.", 422));
    }

    const newEmail = email.toLowerCase();
    const existingEmail = await User.findOne({ email: newEmail });

    if (existingEmail) {
      return next(new HttpError("Email already exists.", 422));
    }

    if (password.trim().length < 8) {
      return next(new HttpError("Password should be at least 8 characters.", 422));
    }

    if (password !== confirmPassword) {
      return next(new HttpError("Passwords do not match.", 422));
    }

    const hashedPassword = await argon2.hash(password, {
      type: argon2.argon2id,
    });
    const newUser = await User.create({ name, email: newEmail, password: hashedPassword });

    res.status(201).json(`New User ${newUser.email} registered.`);
  } catch (error) {
    return next(new HttpError("User registration failed.", 422));
  }
};

// ========== LOGIN A REGISTERED USER ==========
// POST: /api/users/login
// UNPROTECTED ROUTE
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new HttpError("Fill in all fields.", 422));
    }

    const newEmail = email.toLowerCase();
    const existingUser = await User.findOne({ email: newEmail });

    if (!existingUser) {
      return next(new HttpError("Invalid credentials.", 422));
    }

    const comparePassword = await argon2.verify(existingUser.password, password);

    if (!comparePassword) {
      return next(new HttpError("Wrong password.", 422));
    }

    const { _id: id, name } = existingUser;
    const token = jwt.sign({ id, name }, process.env.JWT_SECRET, { expiresIn: "1d" });

    res.status(200).json({ id, name, token });
  } catch (error) {
    return next(new HttpError("Login failed, Kindly check your credentials.", 422));
  }
};

// ========== USER PROFILE ==========
// GET: /api/users/:id
// PROTECTED ROUTE
const getUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    // const { id } = req.user;
    const user = await User.findById(id).select("-password"); // -password will exclude the password while fetching

    if (!user) {
      return next(new HttpError("User not found.", 404));
    }

    res.status(200).json(user);
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== CHANGE USER AVATAR (Profile Picture) ==========
// POST: /api/users/change-avatar
// PROTECTED ROUTE
const changeAvatar = async (req, res, next) => {
  try {
    if (!req.files.avatar) {
      return next(new HttpError("Please choose an image.", 422));
    }

    // find user from database
    const user = await User.findById(req.user.id).select("-password");

    // delete old avatar if exists
    if (user.avatar) {
      fs.unlink(path.join(__dirname, "..", "uploads/users", user.avatar), (error) => {
        if (error) {
          return next(new HttpError(error));
        }
      });
    }

    const { avatar } = req.files;

    // check the avatar file size
    if (avatar.size > 500000) {
      return next(new HttpError("Profile picture is too big, it should be less than 500KB", 422));
    }

    let fileName = avatar.name;
    let splittedFileName = fileName.split(".");
    let newFileName =
      splittedFileName[0] + uuid() + "." + splittedFileName[splittedFileName.length - 1];

    avatar.mv(path.join(__dirname, "..", "/uploads/users", newFileName), async (error) => {
      if (error) {
        return next(new HttpError(error));
      }

      const updatedAvatar = await User.findByIdAndUpdate(
        req.user.id,
        { avatar: newFileName },
        { new: true },
      ).select("-password");

      if (!updatedAvatar) {
        return next(new HttpError("Avatar couldn't be changed.", 422));
      }

      res.status(200).json(updatedAvatar);
    });
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== CHANGE USER DETAILS ==========
// PATCH: /api/users/edit-user
// PROTECTED ROUTE
const editUser = async (req, res, next) => {
  // console.log(req.body);
  try {
    const { name, email, currentPassword, newPassword, confirmNewPassword } = req.body || {};

    if (!name || !email || !currentPassword || !newPassword || !confirmNewPassword) {
      return next(new HttpError("Fill in all fields.", 422));
    }

    // get user from database
    const user = await User.findById(req.user.id);

    if (!user) {
      return next(new HttpError("User not found", 404));
    }

    // new email doesn't already exists
    const existingEmail = await User.findOne({ email });

    if (existingEmail && existingEmail._id.toString() !== req.user.id) {
      return next(new HttpError("Email already exists.", 422));
    }

    // compare current password to database password
    const validatePassword = await argon2.verify(user.password, currentPassword);

    if (!validatePassword) {
      return next(new HttpError("Invalid current password.", 422));
    }

    // compare new passwords
    if (newPassword !== confirmNewPassword) {
      return next(new HttpError("New passwords do not match.", 422));
    }

    // hash new password
    const hashedPassword = await argon2.hash(newPassword, {
      type: argon2.argon2id,
    });

    // update user information in the database
    const userInformation = await User.findByIdAndUpdate(
      req.user.id,
      {
        name,
        email,
        password: hashedPassword,
      },
      {
        new: true,
      },
    );

    res.status(200).json({
      message: "Profile updated successfully.",
      user: {
        id: userInformation._id,
        name: userInformation.name,
        email: userInformation.email,
      },
    });
  } catch (error) {
    return next(new HttpError(error));
  }
};

// ========== GET ALL AUTHORS / USERS ==========
// GET: /api/users
// UNPROTECTED ROUTE
const getAuthors = async (req, res, next) => {
  try {
    const authors = await User.find().select("-password"); // -password will exclude the password while fetching
    res.json(authors);
  } catch (error) {
    return next(new HttpError(error));
  }
};

module.exports = { registerUser, loginUser, getUser, changeAvatar, editUser, getAuthors };
