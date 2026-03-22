import path from "node:path";

export function isSpaNavigationPath(urlPath = "") {
  const pathname = String(urlPath || "").split("?")[0];
  return pathname === "/" || !path.extname(pathname);
}

export function shouldServeSpaFallback(urlPath = "", error = null) {
  return error?.code === "ENOENT" && isSpaNavigationPath(urlPath);
}
