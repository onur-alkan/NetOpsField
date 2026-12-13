import { Directory, File, Paths } from 'expo-file-system';

import { isUriContainedInDirectory } from './uriPath';

function getExtensionFromUri(uri) {
  const cleanUri = uri.split('?')[0];
  const match = cleanUri.match(/\.([a-zA-Z0-9]+)$/);

  if (!match) {
    return '.jpg';
  }

  return `.${match[1].toLowerCase()}`;
}

function ensureFaultPhotosDirectory() {
  const photosDirectory = new Directory(
    Paths.document,
    'netopsfield',
    'fault-photos'
  );

  photosDirectory.create({
    intermediates: true,
    idempotent: true,
  });

  return photosDirectory;
}

function getFaultPhotosDirectoryUri() {
  return new Directory(Paths.document, 'netopsfield', 'fault-photos').uri;
}

export { isUriContainedInDirectory };

export function isAppOwnedFaultPhotoUri(uri) {
  try {
    return isUriContainedInDirectory(uri, getFaultPhotosDirectoryUri());
  } catch (error) {
    return false;
  }
}

export async function persistFaultPhoto(tempUri) {
  const photosDirectory = ensureFaultPhotosDirectory();
  const extension = getExtensionFromUri(tempUri);
  const fileName = `fault-${Date.now()}-${Math.floor(Math.random() * 100000)}${extension}`;
  const destination = new File(photosDirectory, fileName);
  const source = new File(tempUri);

  await source.copy(destination);

  return destination.uri;
}

export function deletePersistedFaultPhoto(uri) {
  if (!isAppOwnedFaultPhotoUri(uri)) {
    return false;
  }

  try {
    const file = new File(uri);

    if (file.exists) {
      file.delete();
    }

    return true;
  } catch (error) {
    // Cleanup must never hide the original caller failure.
    return false;
  }
}

/**
 * Post-commit cleanup for photos that belonged to a deleted fault.
 * Skips URIs still referenced by surviving photo rows.
 * Database and filesystem operations are intentionally not atomic.
 */
export async function cleanupDeletedFaultPhotoUris(db, uris) {
  const uniqueUris = [];
  const seen = new Set();

  for (const uri of Array.isArray(uris) ? uris : []) {
    if (typeof uri !== 'string' || !uri || seen.has(uri)) {
      continue;
    }

    seen.add(uri);
    uniqueUris.push(uri);
  }

  const results = [];

  for (const uri of uniqueUris) {
    if (!isAppOwnedFaultPhotoUri(uri)) {
      results.push({
        uri,
        deleted: false,
        reason: 'not_owned',
      });
      continue;
    }

    try {
      const remaining = await db.getFirstAsync(
        `SELECT id
         FROM photos
         WHERE uri = ?
         LIMIT 1`,
        [uri]
      );

      if (remaining) {
        results.push({
          uri,
          deleted: false,
          reason: 'still_referenced',
        });
        continue;
      }
    } catch (error) {
      results.push({
        uri,
        deleted: false,
        reason: 'reference_check_failed',
      });
      continue;
    }

    const deleted = deletePersistedFaultPhoto(uri);

    results.push({
      uri,
      deleted,
      reason: deleted ? 'deleted_or_missing' : 'cleanup_failed',
    });
  }

  return results;
}
