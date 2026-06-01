import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const packageFile = path.resolve(__dirname, '../ios/App/CapApp-SPM/Package.swift');

const dependencyNeedle = '.package(name: "CapGoogleAuthSPM", path: "../CapGoogleAuth-SPM"),';
const productNeedle = '.product(name: "CapacitorGoogleAuth", package: "CapGoogleAuthSPM"),';

let source = readFileSync(packageFile, 'utf8');

if (!source.includes(dependencyNeedle)) {
  source = source.replace(
    '.package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "8.1.0"),',
    '.package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", exact: "8.1.0"),\n        .package(name: "CapGoogleAuthSPM", path: "../CapGoogleAuth-SPM"),'
  );
}

if (!source.includes(productNeedle)) {
  source = source.replace(
    '.product(name: "Cordova", package: "capacitor-swift-pm"),',
    '.product(name: "Cordova", package: "capacitor-swift-pm"),\n                .product(name: "CapacitorGoogleAuth", package: "CapGoogleAuthSPM"),'
  );
}

writeFileSync(packageFile, source, 'utf8');
console.log('Ensured GoogleAuth SPM package is wired in ios/App/CapApp-SPM/Package.swift');
