import React from "react";

/** Red helper text under a form field; `id` pairs with aria-describedby. */
const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} role="alert" className="mt-1 text-xs text-red-600">
      {message}
    </p>
  ) : null;

export default FieldError;
