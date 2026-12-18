/**
 * QR camera session rules.
 * Native-stack keeps QRScanScreen mounted after navigate, so CameraView
 * must be unmounted whenever the scanner is not the focused, foreground screen.
 */

export function shouldMountQrCamera({ isFocused, appState }) {
  return isFocused === true && appState === 'active';
}

export function canHandleQrScan({
  isFocused,
  appState,
  scanLocked,
  scanned,
}) {
  if (!shouldMountQrCamera({ isFocused, appState })) {
    return false;
  }

  if (scanLocked || scanned) {
    return false;
  }

  return true;
}
