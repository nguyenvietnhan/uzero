/*******************************************************************************

    uZero - Firefox build metadata generator (replaces make-firefox-meta.py)

*/

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

function sortKeys(value) {
    if ( Array.isArray(value) ) {
        return value.map(sortKeys);
    }
    if ( value !== null && typeof value === 'object' ) {
        const out = {};
        for ( const key of Object.keys(value).sort() ) {
            out[key] = sortKeys(value[key]);
        }
        return out;
    }
    return value;
}

const buildDir = process.argv[2];
if ( !buildDir ) {
    console.error('Usage: node tools/make-firefox-meta.mjs <build_dir>');
    process.exit(1);
}

const version = readFileSync(path.join(process.cwd(), 'dist', 'version'), 'utf8').trim();
const manifestPath = path.join(buildDir, 'manifest.json');
if ( existsSync(manifestPath) === false ) {
    console.error(`Missing manifest file: ${manifestPath}`);
    process.exit(1);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.version = version;

// Keep sidebar_action only for 4-part development versions (same rule as upstream)
if ( /^\d+\.\d+\.\d+\.\d+$/.test(version) === false ) {
    delete manifest.sidebar_action;
}

writeFileSync(manifestPath, JSON.stringify(sortKeys(manifest), null, 2) + '\n', 'utf8');
