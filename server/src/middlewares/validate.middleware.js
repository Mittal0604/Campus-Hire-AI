/**
 * Recursively detects MongoDB operator injection keys (keys beginning with '$').
 * Returns the dot-delimited path of the first offending key, or null if clean.
 */
const findDollarOperatorPath = (value, parentPath = '') => {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const found = findDollarOperatorPath(value[i], `${parentPath}[${i}]`);
      if (found) return found;
    }
    return null;
  }

  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      const currentPath = parentPath ? `${parentPath}.${key}` : key;
      if (key.startsWith('$')) {
        return currentPath;
      }
      const nested = findDollarOperatorPath(value[key], currentPath);
      if (nested) return nested;
    }
  }

  return null;
};

/**
 * Reusable Zod validation middleware for req.body and req.query.
 * Blocks '$' operator injection and returns HTTP 400 with field-level errors.
 */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const payload = source === 'query' ? req.query : req.body;

  const unsafePath = findDollarOperatorPath(payload);
  if (unsafePath) {
    return res.status(400).json({
      message: 'Invalid request payload: prohibited "$" operator detected.',
      errors: [
        {
          field: unsafePath,
          message: 'Keys starting with "$" are not permitted.',
        },
      ],
    });
  }

  const parsed = schema.safeParse(payload ?? {});
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => ({
      field: issue.path.length > 0 ? issue.path.join('.') : source,
      message: issue.message,
    }));

    return res.status(400).json({
      message: errors[0]?.message || 'Validation failed.',
      errors,
    });
  }

  if (source === 'query') {
    // Express 5 defines req.query as a getter-only property; store validated query separately.
    req.validatedQuery = parsed.data;
  } else {
    req.body = parsed.data;
  }

  return next();
};
