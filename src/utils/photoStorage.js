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
