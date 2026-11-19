import { Directory, File, Paths } from 'expo-file-system';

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

export async function persistFaultPhoto(tempUri) {
  const photosDirectory = ensureFaultPhotosDirectory();
  const extension = getExtensionFromUri(tempUri);
  const fileName = `fault-${Date.now()}-${Math.floor(Math.random() * 100000)}${extension}`;
  const destination = new File(photosDirectory, fileName);
  const source = new File(tempUri);

  await source.copy(destination);

  return destination.uri;
}

function isAppOwnedFaultPhotoUri(uri) {
  if (typeof uri !== 'string' || !uri) {
    return false;
  }

  return uri.includes('/netopsfield/fault-photos/');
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
    // Cleanup must never hide the original save failure.
    return false;
  }
}
