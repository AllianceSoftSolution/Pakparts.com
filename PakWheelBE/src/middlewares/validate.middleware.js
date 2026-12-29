import { validationResult } from "express-validator";

export const validateRequest = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    // express-validator v7 exposes the field as `path` (v6 used `param`)
    const details = errors.array().map((err) => ({
      field: err.path ?? err.param,
      message: err.msg,
    }));

    // Field -> first message map, handy for showing errors next to inputs
    const fieldErrors = {};
    for (const d of details) {
      if (d.field && !fieldErrors[d.field]) fieldErrors[d.field] = d.message;
    }

    return res.status(400).json({
      message: details[0]?.message || "Validation error",
      details,
      errors: fieldErrors,
    });
  }

  next();
};