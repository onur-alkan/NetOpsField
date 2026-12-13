/**
 * Robust directory containment for app-owned file URIs.
 * Rejects traversal, directory roots, nested paths and unrelated locations.
 */
export function isUriContainedInDirectory(uri, directoryUri) {
  if (typeof uri !== 'string' || typeof directoryUri !== 'string') {
    return false;
  }

  if (!uri.trim() || !directoryUri.trim()) {
    return false;
  }

  function normalize(value) {
    let next = value.trim().split(/[?#]/)[0];

    if (!next) {
      return null;
    }

    try {
      next = decodeURIComponent(next);
    } catch (error) {
      return null;
    }

    next = next.replace(/\\/g, '/');
    next = next.replace(/([^:]\/)\/+/g, '$1');

    const segments = next.split('/');
    if (segments.some((segment) => segment === '..')) {
      return null;
    }

    return next;
  }

  const filePath = normalize(uri);
  const dirPath = normalize(directoryUri);

  if (!filePath || !dirPath) {
    return false;
  }

  const dirPrefix = dirPath.endsWith('/') ? dirPath : `${dirPath}/`;

  if (!filePath.startsWith(dirPrefix)) {
    return false;
  }

  const relative = filePath.slice(dirPrefix.length);

  if (!relative || relative.includes('/')) {
    return false;
  }

  return true;
}
