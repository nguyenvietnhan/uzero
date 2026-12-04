#!/usr/bin/env node
/**
 * uZero cross-platform build & filter-refresh CLI.
 * Works natively on Windows (PowerShell / cmd via Git Bash), macOS, and Linux.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function findBash() {
    if ( process.platform !== 'win32' ) {
        return 'bash';
    }
    const candidates = [
        process.env.GIT_BASH,
        'C:\\Program Files\\Git\\bin\\bash.exe',
        'C:\\Program Files (x86)\\Git\\bin\\bash.exe',
        'C:\\Program Files\\Git\\usr\\bin\\bash.exe',
    ].filter(Boolean);

    try {
        const execPath = execFileSync('git', [ '--exec-path' ], { encoding: 'utf8' }).trim();
        candidates.unshift(path.resolve(execPath, '..', '..', '..', 'bin', 'bash.exe'));
    } catch {
        // Fallback to standard paths above.
    }

    for ( const candidate of candidates ) {
        if ( existsSync(candidate) ) {
            return candidate;
        }
    }
    throw new Error(
        'Git Bash not found. Install Git for Windows or set GIT_BASH to bash.exe.'
    );
}

function runBash(scriptRelPath, args = [], extraEnv = {}) {
    const bash = findBash();
    const result = spawnSync(bash, [ scriptRelPath, ...args ], {
        cwd: ROOT_DIR,
        env: { ...process.env, ...extraEnv },
        stdio: 'inherit',
    });
    if ( result.error ) {
        throw result.error;
    }
    if ( result.status !== 0 ) {
        const err = new Error(`Command failed (${scriptRelPath}) with exit code ${result.status}`);
        err.exitCode = result.status ?? 1;
        throw err;
    }
}

function getDirStats(dirPath) {
    let files = 0;
    let bytes = 0;
    const walk = dir => {
        for ( const entry of readdirSync(dir, { withFileTypes: true }) ) {
            const full = path.join(dir, entry.name);
            if ( entry.isDirectory() ) {
                walk(full);
            } else if ( entry.isFile() ) {
                files += 1;
                bytes += statSync(full).size;
            }
        }
    };
    if ( existsSync(dirPath) ) {
        walk(dirPath);
    }
    return { files, bytes };
}

function printMv3Summary(platform = 'chromium') {
    const outDir = path.join(ROOT_DIR, 'dist', 'build', `uBOLite.${platform}`);
    const manifest = JSON.parse(readFileSync(path.join(outDir, 'manifest.json'), 'utf8'));
    const enabled = (manifest.declarative_net_request?.rule_resources || [])
        .filter(r => r.enabled)
        .map(r => r.id);
    const { files, bytes } = getDirStats(outDir);
    const mb = (bytes / (1024 * 1024)).toFixed(2);
    console.log(`\n[uZero MV3] Version: ${manifest.version}`);
    console.log(`[uZero MV3] Default enabled rulesets (${enabled.length}): ${enabled.join(', ')}`);
    console.log(`[uZero MV3] Clean package footprint: ${files} files, ${mb} MB`);
    console.log(`[uZero MV3] Output: ${outDir}`);
}

function refreshMv3() {
    const cacheDir = path.join(ROOT_DIR, 'dist', 'build', 'mv3-data', 'chromium');
    const backupDir = path.join(ROOT_DIR, 'dist', 'build', 'mv3-data', '.chromium.bak');

    rmSync(backupDir, { recursive: true, force: true });
    let hadCache = false;
    if ( existsSync(cacheDir) ) {
        renameSync(cacheDir, backupDir);
        hadCache = true;
    }

    console.log('[uZero MV3] Fetching fresh upstream filter lists (uAssets, EasyList, ABPVN, etc.)...');
    try {
        runBash('tools/make-mv3.sh', [ 'chromium' ]);
        rmSync(backupDir, { recursive: true, force: true });
        printMv3Summary();
    } catch (err) {
        if ( hadCache && existsSync(backupDir) ) {
            rmSync(cacheDir, { recursive: true, force: true });
            renameSync(backupDir, cacheDir);
            console.error('[uZero MV3] Refresh failed; restored previous local filter cache.');
        }
        throw err;
    }
}

function buildFirefox() {
    const uAssetsMain = path.join(ROOT_DIR, 'dist', 'build', 'uAssets', 'main');
    const uAssetsProd = path.join(ROOT_DIR, 'dist', 'build', 'uAssets', 'prod');
    if ( existsSync(uAssetsMain) === false || existsSync(uAssetsProd) === false ) {
        console.log('[uZero Firefox] Pulling upstream uAssets mirrors...');
        rmSync(path.join(ROOT_DIR, 'dist', 'build', 'uAssets'), { recursive: true, force: true });
        runBash('tools/pull-assets.sh');
    }
    runBash('tools/make-firefox.sh');
}

function refreshFirefox() {
    const uAssetsMain = path.join(ROOT_DIR, 'dist', 'build', 'uAssets', 'main');
    const uAssetsProd = path.join(ROOT_DIR, 'dist', 'build', 'uAssets', 'prod');
    if ( existsSync(uAssetsMain) && existsSync(uAssetsProd) ) {
        console.log('[uZero Firefox] Updating local uAssets mirrors...');
        execFileSync('git', [ '-C', uAssetsMain, 'fetch', '--depth', '1', 'origin' ], { stdio: 'inherit' });
        execFileSync('git', [ '-C', uAssetsMain, 'reset', '--hard', 'FETCH_HEAD' ], { stdio: 'inherit' });
        execFileSync('git', [ '-C', uAssetsProd, 'fetch', '--depth', '1', 'origin' ], { stdio: 'inherit' });
        execFileSync('git', [ '-C', uAssetsProd, 'reset', '--hard', 'FETCH_HEAD' ], { stdio: 'inherit' });
    } else {
        rmSync(path.join(ROOT_DIR, 'dist', 'build', 'uAssets'), { recursive: true, force: true });
        runBash('tools/pull-assets.sh');
    }
    runBash('tools/make-firefox.sh');
}

const cmd = process.argv[2];
try {
    switch ( cmd ) {
    case 'build:mv3':
        runBash('tools/make-mv3.sh', [ 'chromium' ]);
        printMv3Summary('chromium');
        break;
    case 'build:mv3:release':
        runBash('tools/make-mv3.sh', [ 'chromium' ], { RELEASE: '1' });
        printMv3Summary('chromium');
        break;
    case 'build:edge':
        runBash('tools/make-mv3.sh', [ 'edge' ], process.argv[3] === '--release' ? { RELEASE: '1' } : {});
        printMv3Summary('edge');
        break;
    case 'refresh:mv3':
        refreshMv3();
        break;
    case 'build:firefox':
        buildFirefox();
        break;
    case 'refresh:firefox':
        refreshFirefox();
        break;
    case 'build:dig':
        runBash('tools/make-dig.sh');
        break;
    default:
        console.error(`Unknown uZero CLI command: ${cmd || '(none)'}`);
        console.error('Available commands: build:mv3 | build:mv3:release | build:edge | refresh:mv3 | build:firefox | refresh:firefox | build:dig');
        process.exit(1);
    }
} catch (err) {
    console.error(err.message || err);
    process.exit(err.exitCode ?? 1);
}
