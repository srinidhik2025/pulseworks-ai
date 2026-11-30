
const sanitizeObject = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeObject);
  }

  if (value !== null && typeof value === 'object') {
    const cleanObject = {};

    for (const [key, item] of Object.entries(value)) {
      // Reject MongoDB operator keys and dotted keys
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }

      cleanObject[key] = sanitizeObject(item);
    }

    return cleanObject;
  }

  return value;
};

const sanitizeInput = (req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }

  next();
};

export default sanitizeInput;
