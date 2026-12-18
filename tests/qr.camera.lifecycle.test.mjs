import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

import { assert } from './helpers/assertCount.mjs';
import {
  canHandleQrScan,
  shouldMountQrCamera,
} from '../src/utils/qrCameraLifecycle.js';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('QR camera lifecycle', () => {
  it('mounts the camera only while focused and foregrounded', () => {
    assert.equal(
      shouldMountQrCamera({ isFocused: true, appState: 'active' }),
      true
    );
    assert.equal(
      shouldMountQrCamera({ isFocused: false, appState: 'active' }),
      false
    );
    assert.equal(
      shouldMountQrCamera({ isFocused: true, appState: 'background' }),
      false
    );
    assert.equal(
      shouldMountQrCamera({ isFocused: true, appState: 'inactive' }),
      false
    );
  });

  it('rejects scans after focus loss, backgrounding or an existing lock', () => {
    assert.equal(
      canHandleQrScan({
        isFocused: true,
        appState: 'active',
        scanLocked: false,
        scanned: false,
      }),
      true
    );
    assert.equal(
      canHandleQrScan({
        isFocused: false,
        appState: 'active',
        scanLocked: false,
        scanned: false,
      }),
      false
    );
    assert.equal(
      canHandleQrScan({
        isFocused: true,
        appState: 'background',
        scanLocked: false,
        scanned: false,
      }),
      false
    );
    assert.equal(
      canHandleQrScan({
        isFocused: true,
        appState: 'active',
        scanLocked: true,
        scanned: false,
      }),
      false
    );
    assert.equal(
      canHandleQrScan({
        isFocused: true,
        appState: 'active',
        scanLocked: false,
        scanned: true,
      }),
      false
    );
  });

  it('unmounts CameraView in QRScanScreen when the scanner is not active', () => {
    const source = readFileSync(
      join(projectRoot, 'src/screens/QRScanScreen.js'),
      'utf8'
    );

    assert.match(source, /useIsFocused/);
    assert.match(source, /AppState/);
    assert.match(source, /shouldMountQrCamera/);
    assert.match(source, /canHandleQrScan/);
    assert.match(source, /\{cameraMounted \? \(/);
    assert.match(source, /<CameraView/);
    assert.match(source, /navigation\.navigate\('DeviceDetail'/);
    assert.match(source, /scanLockRef/);
    assert.match(source, /Tekrar Tara/);
  });
});
