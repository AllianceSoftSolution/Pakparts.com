import React, { useEffect, useState } from "react";
import { CatalogToast } from "@/components/common/CatalogKit";
import { APP_TOAST_EVENT } from "@/utils/appToast";

const GlobalToast = () => {
  const [toast, setToast] = useState({ open: false, message: "", type: "info" });
  useEffect(() => {
    let timer;
    const onToast = (e) => {
      clearTimeout(timer);
      setToast({ open: true, message: e.detail?.message || "", type: e.detail?.type || "info" });
      timer = setTimeout(() => setToast((x) => ({ ...x, open: false })), 4000);
    };
    window.addEventListener(APP_TOAST_EVENT, onToast);
    return () => { clearTimeout(timer); window.removeEventListener(APP_TOAST_EVENT, onToast); };
  }, []);
  return <CatalogToast toast={toast} onClose={() => setToast((x) => ({ ...x, open: false }))} />;
};

export default GlobalToast;
