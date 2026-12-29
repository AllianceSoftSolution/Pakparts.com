import { tr } from "@/i18n/tr";
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8001";

export { API_BASE_URL };

export const getToken = () =>
  window.localStorage.getItem("authToken") ||
  window.sessionStorage.getItem("authToken");

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const buildUrl = (path) => {
  if (!path) return API_BASE_URL;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
};

export async function apiFetch(path, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    auth = true,
    signal,
  } = options;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const requestHeaders = { ...headers };

  if (auth) {
    const token = getToken();
    if (token && !requestHeaders.Authorization) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  if (body && !isFormData && !requestHeaders["Content-Type"]) {
    requestHeaders["Content-Type"] = "application/json";
  }

  let requestBody = body;
  if (body && !isFormData && typeof body === "object") {
    requestBody = JSON.stringify(body);
  }

  const response = await fetch(buildUrl(path), {
    method,
    headers: requestHeaders,
    body: requestBody,
    signal,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      data.message || tr("ui.err_request"),
      response.status,
      data
    );
  }

  return data;
}

/** Pull the filename out of a Content-Disposition header (RFC 5987 aware). */
const parseDispositionFileName = (header) => {
  if (!header) return "";
  const star = /filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)/.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {
      /* fall through */
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(header);
  return plain ? plain[1].trim() : "";
};

/**
 * Authenticated GET that returns a file instead of JSON.
 * Resolves to { blob, fileName, headers }; throws ApiError with the server's message.
 */
export async function apiDownload(path, options = {}) {
  const { headers = {}, auth = true, signal } = options;
  const requestHeaders = { ...headers };
  if (auth) {
    const token = getToken();
    if (token && !requestHeaders.Authorization) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(buildUrl(path), {
    method: "GET",
    headers: requestHeaders,
    signal,
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new ApiError(data.message || tr("ui.err_download"), response.status, data);
  }

  const blob = await response.blob();
  return {
    blob,
    fileName: parseDispositionFileName(response.headers.get("Content-Disposition")),
    headers: response.headers,
  };
}

/** Save a Blob to disk through a temporary <a download> link (no new tab). */
export function saveBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || "download";
  link.rel = "noopener";
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const apiGet = (path, options = {}) =>
  apiFetch(path, { ...options, method: "GET" });

export const apiPost = (path, body, options = {}) =>
  apiFetch(path, { ...options, method: "POST", body });

export const apiPatch = (path, body, options = {}) =>
  apiFetch(path, { ...options, method: "PATCH", body });

export const apiDelete = (path, options = {}) =>
  apiFetch(path, { ...options, method: "DELETE" });

export async function uploadFile(file) {
  if (!file) return "";

  const formData = new FormData();
  formData.append("file", file);

  const data = await apiPost("/api/upload/file", formData);
  const url =
    data.url ||
    data.secure_url ||
    data.file?.url ||
    data.file?.secure_url ||
    data.data?.url ||
    data.data?.secure_url ||
    null;

  if (!url) {
    throw new Error(tr("ui.err_upload_no_url"));
  }

  return url;
}

export const isUnauthorized = (error) =>
  error?.status === 401 || error?.status === 403;
