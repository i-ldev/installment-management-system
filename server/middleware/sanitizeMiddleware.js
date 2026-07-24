const sanitize = (obj) => {
  if (obj && typeof obj === 'object') {
    for (let key in obj) {
      // If the key itself contains $ or ., delete it (prevents NoSQL injection)
      if (key.includes('$') || key.includes('.')) {
        delete obj[key];
      } else {
        // Recursively check nested objects/arrays
        sanitize(obj[key]);
      }
    }
  }
};

module.exports = (req, res, next) => {
  sanitize(req.body);
  sanitize(req.params);
  sanitize(req.query);
  next();
};