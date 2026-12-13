/**
 * Robust directory containment and owned-file identity for app photo URIs.
 *
 * Strict identity rejects whitespace, query/fragment aliases, percent-encoding,
 * traversal, directory roots/aliases and paths outside the owned directory.
 * Loose identity is used only to detect surviving DB aliases of the same file.
 */

function collapseSlashes(value) {
  // Preserve URI authority slashes (file:///...); only collapse elsewhere.
  return value.replace(/\\/g, '/').replace(/([^:/])\/+/g, '$1/');
}

function decodeOnceOrNull(value) {
  try {
    return decodeURIComponent(value);
  } catch (error) {
    return null;
  }
}

function rejectControlChars(value) {
  return /[\u0000-\u001f\u007f]/.test(value) || /%00/i.test(value);
}

function hasDotSegment(pathValue) {
  return pathValue.split('/').some((segment) => segment === '.' || segment === '..');
}

function buildDirPrefix(dirPath) {
  return dirPath.endsWith('/') ? dirPath : `${dirPath}/`;
}

function relativeOwnedFile(filePath, dirPath) {
  const dirPrefix = buildDirPrefix(dirPath);

  if (!filePath.startsWith(dirPrefix)) {
    return null;
  }

  const relative = filePath.slice(dirPrefix.length);

  if (!relative || relative.includes('/')) {
    return null;
  }

  if (relative === '.' || relative === '..') {
    return null;
  }

  if (rejectControlChars(relative)) {
    return null;
  }

  return relative;
}

/**
 * Strict canonical owned file identity, or null when the URI is ambiguous.
 * Expo-generated photo URIs under the owned directory should pass.
 */
export function getStrictOwnedFileIdentity(uri, directoryUri) {
  if (typeof uri !== 'string' || typeof directoryUri !== 'string') {
    return null;
  }

  // Reject whitespace / query / fragment aliases; do not silently normalize them.
  if (uri !== uri.trim() || !uri) {
    return null;
  }

  if (directoryUri !== directoryUri.trim() || !directoryUri) {
    return null;
  }

  if (/[?#]/.test(uri) || /[?#]/.test(directoryUri)) {
    return null;
  }

  if (rejectControlChars(uri) || rejectControlChars(directoryUri)) {
    return null;
  }

  const decodedUri = decodeOnceOrNull(uri);
  const decodedDir = decodeOnceOrNull(directoryUri);

  if (decodedUri === null || decodedDir === null) {
    return null;
  }

  // Any percent-encoding is non-canonical for ownership (e.g. fault-1%2ejpg).
  if (decodedUri !== uri || decodedDir !== directoryUri) {
    return null;
  }

  if (rejectControlChars(decodedUri) || rejectControlChars(decodedDir)) {
    return null;
  }

  const filePath = collapseSlashes(decodedUri);
  const dirPath = collapseSlashes(decodedDir);

  if (hasDotSegment(filePath) || hasDotSegment(dirPath)) {
    return null;
  }

  const relative = relativeOwnedFile(filePath, dirPath);

  if (!relative) {
    return null;
  }

  return `${buildDirPrefix(dirPath)}${relative}`;
}

/**
 * Best-effort identity used only to detect alias references of the same file.
 * Never used alone to authorize filesystem deletion.
 */
export function getLooseOwnedFileIdentity(uri, directoryUri) {
  if (typeof uri !== 'string' || typeof directoryUri !== 'string') {
    return null;
  }

  if (!uri.trim() || !directoryUri.trim()) {
    return null;
  }

  const strippedUri = uri.trim().split(/[?#]/)[0];
  const strippedDir = directoryUri.trim().split(/[?#]/)[0];

  if (!strippedUri || !strippedDir) {
    return null;
  }

  if (rejectControlChars(strippedUri) || rejectControlChars(strippedDir)) {
    return null;
  }

  const decodedUri = decodeOnceOrNull(strippedUri);
  const decodedDir = decodeOnceOrNull(strippedDir);

  if (decodedUri === null || decodedDir === null) {
    return null;
  }

  // Still-encoded after one decode => ambiguous.
  if (/%[0-9a-fA-F]{2}/.test(decodedUri) || /%[0-9a-fA-F]{2}/.test(decodedDir)) {
    return null;
  }

  if (rejectControlChars(decodedUri) || rejectControlChars(decodedDir)) {
    return null;
  }

  const filePath = collapseSlashes(decodedUri);
  const dirPath = collapseSlashes(decodedDir);

  if (hasDotSegment(filePath) || hasDotSegment(dirPath)) {
    return null;
  }

  const relative = relativeOwnedFile(filePath, dirPath);

  if (!relative) {
    return null;
  }

  return `${buildDirPrefix(dirPath)}${relative}`;
}

/**
 * True when a surviving DB URI may identify the same owned file as the
 * strict deletion candidate. Fails closed when identity is uncertain.
 */
export function mayShareOwnedFileIdentity(candidateUri, otherUri, directoryUri) {
  const candidateId = getStrictOwnedFileIdentity(candidateUri, directoryUri);

  if (!candidateId) {
    return true;
  }

  const otherStrict = getStrictOwnedFileIdentity(otherUri, directoryUri);

  if (otherStrict === candidateId) {
    return true;
  }

  const otherLoose = getLooseOwnedFileIdentity(otherUri, directoryUri);

  if (otherLoose === candidateId) {
    return true;
  }

  // Uncertain surviving URI under the owned photos area: fail closed.
  if (otherStrict === null && otherLoose === null) {
    const raw = String(otherUri || '').trim().toLowerCase();
    if (raw.includes('fault-photos')) {
      return true;
    }
  }

  return false;
}

export function isUriContainedInDirectory(uri, directoryUri) {
  return getStrictOwnedFileIdentity(uri, directoryUri) !== null;
}
