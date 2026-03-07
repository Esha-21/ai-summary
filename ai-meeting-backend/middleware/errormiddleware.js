// const errorHandler = (err, req, res, next) => {
//   res.status(500).json({
//     message: err.message || "Server Error"
//   });
// };

// module.exports = { errorHandler };
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  res.status(500).json({
    message: err.message || "Internal Server Error"
  });
};

module.exports = errorHandler;