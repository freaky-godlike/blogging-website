// Unsupported 404 routes
const notFound = (req, res, next) => {
  const error = new Error(`Not found - ${req.originalUrl}.`);
  res.status(404);
  next(error);
};

// Middleare to handle errors
const errorHandler = (error, req, res, next) => {
  if (error.headerSent) {
    return next(error);
  }

  res.status(error.code || 500).json({ message: error.message || "An Unknown Error Occured!" });
};

module.exports = { notFound, errorHandler };
