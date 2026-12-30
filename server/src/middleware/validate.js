import { AppError } from '../utils/AppError.js';

/**
 * Validates parts of the request and stores the parsed result on `req.valid`. Controllers read
 * only from there. Zod drops unknown keys, which blocks mass assignment (such as sending
 * `user`) and MongoDB operator injection (such as sending { "$gt": "" } for a string).
 */
export function validate(schemas) {
  return (req, _res, next) => {
    req.valid = {};
    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        const fields = {};
        for (const issue of result.error.issues) {
          fields[issue.path[0] ?? part] ??= issue.message;
        }
        throw new AppError(400, 'Please check the highlighted fields', fields);
      }
      req.valid[part] = result.data;
    }
    next();
  };
}
