import React, { useEffect, useId, useMemo } from "react";
import LogoDropzone from "@/components/common/LogoDropzone";

/**
 * RowImagePicker — compact image dropzone used by the multi-row "Add" modals
 * (Models / Years). Same props as before; the parent owns the File.
 */
const RowImagePicker = ({ file, onChange, label, hint, error, disabled = false }) => {
  const id = `row-image-${useId().replace(/:/g, "")}`;
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : ""), [file]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return (
    <div>
      <LogoDropzone
        id={id}
        label={label}
        variant="image"
        compact
        file={file}
        previewUrl={preview}
        onSelect={(f) => onChange(f)}
        onRemove={() => onChange(null)}
        error={error}
        disabled={disabled}
      />
      {!file && hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
    </div>
  );
};

export default RowImagePicker;
