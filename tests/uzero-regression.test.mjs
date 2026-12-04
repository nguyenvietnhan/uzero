import '../src/js/resources/json-edit.js';
import '../src/js/resources/prevent-xhr.js';
import * as makeScriptlets from '../src/js/make-scriptlets.js';
import {
    AstFilterParser,
    NODE_TYPE_NET_OPTION_NAME_SCRIPT,
    parseReplaceByRegexValue,
} from '../src/js/static-filtering-parser.js';
import { CompiledListReader, CompiledListWriter } from '../src/js/static-filtering-io.js';
import {
    deserialize,
    isCompressed,
    serialize,
} from '../src/js/s14e-serializer.js';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import {
    matchObjectPropertiesFn,
    parsePropertiesToMatchFn,
} from '../src/js/resources/utils.js';
import { ArglistParser } from '../src/js/arglist-parser.js';
import DynamicURLRuleFiltering from '../src/js/url-net-filtering.js';
import { FilteringContext } from '../src/js/filtering-context.js';
import HNTrieContainer from '../src/js/hntrie.js';
import { JSONPath } from '../src/js/jsonpath.js';
import assert from 'node:assert/strict';
import { registeredScriptlets } from '../src/js/resources/base.js';
import { test } from 'node:test';
import { urlSkip } from '../src/js/urlskip.js';

// Ensure browser-like globals exist in Node before importing browser-targeted modules
if ( globalThis.self === undefined ) {
    globalThis.self = globalThis;
}
if ( globalThis.XMLHttpRequest === undefined ) {
    globalThis.XMLHttpRequest = class XMLHttpRequest {
        open() {}
        send() {}
    };
}
if ( globalThis.scriptletGlobals === undefined ) {
    globalThis.scriptletGlobals = new Map();
}
if ( globalThis.chrome === undefined ) {
    globalThis.chrome = {
        runtime: {
            getURL: p => `chrome-extension://uzero-test/${p}`,
            getManifest: () => ({ version: '1.0' }),
            onMessage: { addListener() {} },
        },
        declarativeNetRequest: {
            MAX_NUMBER_OF_REGEX_RULES: 1000,
            isRegexSupported: async () => ({ isSupported: true }),
        },
        storage: {
            local: { get: async () => ({}), set: async () => {}, remove: async () => {} },
            session: { get: async () => ({}), set: async () => {}, remove: async () => {} },
        },
    };
}

// Load RegexAnalyzer BEFORE dynamically importing regex-analyzer.js
await import('../src/lib/regexanalyzer/regex.js');
const { isRE2, tokenizableStrFromRegex } = await import('../src/js/regex-analyzer.js');

/******************************************************************************/

test('HNTrieContainer: 255-char hostname near buffer boundary & fromSelfie page-alignment', () => {
    const container = new HNTrieContainer();
    const iroot = container.createTrie();
    const longHost = `${'a'.repeat(60)}.${'b'.repeat(60)}.${'c'.repeat(60)}.${'d'.repeat(60)}.com`;
    assert.ok(longHost.length >= 245 && longHost.length <= 255);
    for ( let i = 0; i < 400; i++ ) {
        container.setNeedle(`h${i}.example-${i % 17}.test`).add(iroot);
    }
    assert.equal(container.setNeedle(longHost).add(iroot), 1);
    assert.notEqual(container.setNeedle(longHost).matches(iroot), -1);

    // Serialize + deserialize with small buffer (smaller than 65536 page size)
    const selfie = container.toSelfie();
    const restored = new HNTrieContainer();
    assert.equal(restored.fromSelfie(selfie), true);
    assert.notEqual(restored.setNeedle(longHost).matches(iroot), -1);
    // Adding new entries after fromSelfie must not write OOB or infinite loop
    const extraHost = 'brand-new-after-selfie.uzero.test';
    assert.equal(restored.setNeedle(extraHost).add(iroot), 1);
    assert.notEqual(restored.setNeedle(extraHost).matches(iroot), -1);
    assert.equal(restored.setNeedle('nonexistent.invalid').matches(iroot), -1);
});

/******************************************************************************/

test('s14e-serializer: preserves trailing 1..3 bytes & LZ4 round-trip', () => {
    for ( const len of [ 1, 2, 3, 5, 6, 7, 17, 19, 257, 258, 259 ] ) {
        const arr = new Uint8Array(len);
        for ( let i = 0; i < len; i++ ) {
            arr[i] = (i * 37 + 13) & 0xff;
        }
        const raw = serialize(arr);
        const out = deserialize(raw);
        assert.ok(out instanceof Uint8Array);
        assert.equal(out.length, len, `length mismatch for len=${len}`);
        assert.deepEqual(Array.from(out), Array.from(arr), `byte mismatch for len=${len}`);
    }

    // Trailing bytes after long zero run (exercises sparseArrayBufferFromStr k=0 path)
    const sparse = new Uint8Array(1027);
    sparse[1024] = 0xAA;
    sparse[1025] = 0xBB;
    sparse[1026] = 0xCC;
    const sparseOut = deserialize(serialize(sparse));
    assert.deepEqual(Array.from(sparseOut), Array.from(sparse));

    // Compressible payload triggers LZ4 and round-trips cleanly
    const big = { repeated: 'uZero-test-pattern-'.repeat(2000), bytes: sparse };
    const compressed = serialize(big, { compress: true });
    assert.equal(isCompressed(compressed), true);
    const decoded = deserialize(compressed);
    assert.equal(decoded.repeated, big.repeated);
    assert.deepEqual(Array.from(decoded.bytes), Array.from(sparse));
});

/******************************************************************************/

test('FilteringContext: setTabDomain & prototype constant bitmasks', () => {
    const fctxt = new FilteringContext();
    fctxt.setTabDomain('example.com');
    assert.equal(fctxt.tabDomain, 'example.com');
    // Bitmask constants live on prototype, keeping per-instance own properties compact
    assert.equal(fctxt.SUB_FRAME, FilteringContext.SUB_FRAME);
    assert.equal(fctxt.SCRIPT, FilteringContext.SCRIPT);
    assert.equal(Object.hasOwn(fctxt, 'SUB_FRAME'), false);
    assert.ok(Object.keys(fctxt).length <= 24, `expected <=24 own keys, got ${Object.keys(fctxt).length}`);
});

/******************************************************************************/

test('DynamicURLRuleFiltering: assign deep-clones RuleEntry & mustAllowCellZ works', () => {
    const src = new DynamicURLRuleFiltering();
    src.setRule('example.com', 'https://cdn.example.com/a.js', 'script', 2);
    const dst = new DynamicURLRuleFiltering();
    dst.assign(src);

    assert.equal(dst.mustAllowCellZ('example.com', 'https://cdn.example.com/a.js', 'script'), true);
    assert.equal(dst.mustAllowCellZ('example.com', 'https://cdn.example.com/b.js', 'script'), false);

    // Mutate src; dst must remain isolated
    src.setRule('example.com', 'https://cdn.example.com/a.js', 'script', 1);
    assert.equal(src.mustAllowCellZ('example.com', 'https://cdn.example.com/a.js', 'script'), false);
    assert.equal(dst.mustAllowCellZ('example.com', 'https://cdn.example.com/a.js', 'script'), true);
});

/******************************************************************************/

test('urlSkip: rejects non-http schemes in +https and avoids double-decoding in &i', () => {
    assert.equal(
        urlSkip('javascript://example.com/%0aalert(1)', false, [ '+https' ]),
        undefined
    );
    assert.equal(
        urlSkip('HTTP://example.com/path', false, [ '+https' ]),
        'https://example.com/path'
    );
    assert.equal(
        urlSkip('example.com/path', false, [ '+https' ]),
        'https://example.com/path'
    );
    // &1 extracts decoded param name once; %2520 must remain %20 (not double-decoded to space)
    const skipped = urlSkip(
        'https://pixiv.net/jump.php?https%3A%2F%2Fexample.com%2Fa%2520b',
        false,
        [ '&1' ]
    );
    assert.equal(skipped, 'https://example.com/a%20b');
});

/******************************************************************************/

test('JSONPath: negated regex, trailing escaped backslash, and unquoted bracket identifiers', () => {
    const data = {
        items: [
            { name: 'alpha' },
            { name: 'beta' },
            { name: 'alphabet' },
        ],
        'a\\': 42,
    };
    const jp1 = JSONPath.create('$.items[?!@.name=/^alpha/]');
    assert.equal(jp1.valid, true);
    const res1 = jp1.evaluate(data);
    assert.deepEqual(res1, [ [ '$', 'items', 1 ] ]);

    const jp2 = JSONPath.create("$['a\\\\']");
    assert.equal(jp2.valid, true);
    const res2 = jp2.evaluate(data);
    assert.deepEqual(res2, [ [ '$', 'a\\' ] ]);

    // Non-v2 unquoted bracket identifier resets needIdentifier properly
    const jp3 = JSONPath.create('$[items][0][name]');
    assert.equal(jp3.valid, true);
    const res3 = jp3.evaluate(data);
    assert.deepEqual(res3, [ [ '$', 'items', 0, 'name' ] ]);

    // Two adjacent unquoted identifiers without comma must be rejected
    const jpBad = JSONPath.create('$[items foo]');
    assert.equal(jpBad.valid, false);
});

/******************************************************************************/

test('regex-analyzer: rejects backreferences in isRE2 and handles positive lookarounds', () => {
    assert.equal(isRE2('(foo)\\1'), false);
    assert.equal(isRE2('foo|bar'), true);
    // Positive lookahead must not leak unconsumed characters into tokenizable prefix
    const tok = tokenizableStrFromRegex('(?=foo)bar');
    assert.equal(tok.includes('foo'), false);
    assert.equal(tok.includes('bar'), true);
});

/******************************************************************************/

test('AstFilterParser & ArglistParser: replace regex, whitespace args, hosts, badTypes, walker recycling', () => {
    // parseReplaceByRegexValue preserves quotes
    const rep = parseReplaceByRegexValue('/"ad"/""/g');
    assert.ok(rep !== undefined);
    assert.equal(rep.re.source, '"ad"');
    assert.equal(rep.replacement, '""');

    // ArglistParser handles whitespace-only unquoted arg cleanly
    const ap = new ArglistParser(',');
    const s = 'foo,   ,bar';
    const a1 = ap.nextArg(s, 0);
    assert.equal(s.slice(a1.argBeg, a1.argEnd), 'foo');
    const a2 = ap.nextArg(s, a1.separatorEnd);
    assert.equal(s.slice(a2.argBeg, a2.argEnd), '');
    const a3 = ap.nextArg(s, a2.separatorEnd);
    assert.equal(s.slice(a3.argBeg, a3.argEnd), 'bar');

    // Leading-whitespace hosts file line preserves full hostname
    const parser = new AstFilterParser();
    parser.parse('   0.0.0.0 ads.example.com');
    assert.equal(parser.isNetworkFilter(), true);
    assert.equal(parser.getNetPattern(), 'ads.example.com');

    // badTypes flags the target option node (not node 0)
    const restricted = new AstFilterParser({ badTypes: [ NODE_TYPE_NET_OPTION_NAME_SCRIPT ] });
    restricted.parse('||example.com^$script');
    assert.equal(restricted.hasError(), true);
    const scriptNode = restricted.getBranchFromType(NODE_TYPE_NET_OPTION_NAME_SCRIPT);
    assert.notEqual(scriptNode, 0);
    assert.notEqual(restricted.getNodeFlags(scriptNode), 0);

    // findDescendantByType recycles AstWalker back into walkerJunkyard
    parser.parse('||example.com^$from=foo.com');
    const beforeLen = parser.walkerJunkyard.length;
    const fromVal = parser.getNetOptionValue(parser.nodeTypeRegister[0]);
    void fromVal;
    assert.ok(parser.walkerJunkyard.length >= beforeLen);
});

/******************************************************************************/

test('CompiledListReader: newline-anchored block-end search prevents false early termination', () => {
    const writer = new CompiledListWriter();
    writer.select('blockA');
    writer.push('line1');
    writer.push('payload containing #block-end-1 inside text');
    writer.push('line3');
    const serialized = writer.toString();

    const reader = new CompiledListReader(serialized);
    reader.select('blockA');
    const lines = [];
    while ( reader.next() ) {
        lines.push(JSON.parse(reader.line));
    }
    assert.deepEqual(lines, [
        'line1',
        'payload containing #block-end-1 inside text',
        'line3',
    ]);
});

/******************************************************************************/

test('Scriptlets & Resources: trusted-prevent-xhr requiresTrust, parsePropertiesToMatch, importScriptlet alias', () => {
    const trustedXhr = registeredScriptlets.find(s => s.name === 'trusted-prevent-xhr.js');
    assert.ok(trustedXhr !== undefined);
    assert.equal(trustedXhr.requiresTrust, true);

    const parsed = parsePropertiesToMatchFn('url:https://example.com:8443/path', 'url');
    assert.equal(parsed.size, 1);
    assert.ok(matchObjectPropertiesFn(parsed, { url: 'https://example.com:8443/path' }) !== undefined);
    assert.equal(matchObjectPropertiesFn(parsed, { url: 'https://other.invalid/' }), undefined);

    makeScriptlets.resetAll();
    makeScriptlets.importScriptlet({
        name: 'custom-test.js',
        aliases: [ 'ct.js' ],
        code: 'function customTest() { return 1; }',
    });
    const compileArgs = {
        args: [ 'ct' ],
        matches: [ 'example.com' ],
        excludeMatches: [],
        trustedSource: true,
    };
    makeScriptlets.compile('test-ruleset', compileArgs);
    // Alias 'ct' must resolve to 'custom-test.js' (NOT random zeta_... funcName)
    assert.equal(compileArgs.args[0], 'custom-test.js');
});

/******************************************************************************/

test('StaticNetFilteringEngine (built dig): IPv4/IPv6 LAN+loopback, DNR headers+important, fromSelfie checksum, non-ASCII', async t => {
    const snfePath = new URL('../dist/build/uBlock0.dig/js/static-net-filtering.js', import.meta.url);
    if ( existsSync(snfePath) === false ) {
        t.skip('Build artifact not found');
        return;
    }
    const { default: snfe } = await import(snfePath.href);
    const { AstFilterParser: DigParser } = await import(
        new URL('../dist/build/uBlock0.dig/js/static-filtering-parser.js', import.meta.url).href
    );
    const { FilteringContext: DigFctxt } = await import(
        new URL('../dist/build/uBlock0.dig/js/filtering-context.js', import.meta.url).href
    );

    const parser = new DigParser();
    const compiler = snfe.createCompiler();
    const writer = new CompiledListWriter();
    const rules = [
        '||lan-test.invalid^$ipaddress=lan',
        '||loop-test.invalid^$ipaddress=loopback',
        '||hdr-test.invalid^$responseheader=x-test,important',
        '||redir-test.invalid^$script,redirect=noopjs,important',
        '@@||redir-test.invalid^$script,redirect=noopjs',
        '||nonascii.invalid/café/$script',
    ];
    for ( const raw of rules ) {
        parser.parse(raw);
        assert.equal(compiler.compile(parser, writer), true, `failed to compile: ${raw}`);
    }
    snfe.reset();
    snfe.fromCompiled(new CompiledListReader(writer.toString()));
    snfe.freeze();

    const fctxt = new DigFctxt();
    fctxt.setDocOriginFromURL('https://site.invalid/');
    fctxt.setType('script');

    // LAN IP checks: 172.16/12, ::ffff:172.16.0.1, fe80::1
    fctxt.setURL('https://lan-test.invalid/a.js');
    fctxt.ipaddress = '172.16.5.4';
    assert.equal(snfe.matchRequest(fctxt), 1);
    fctxt.ipaddress = '::ffff:172.16.5.4';
    assert.equal(snfe.matchRequest(fctxt), 1);
    fctxt.ipaddress = 'fe80::1';
    assert.equal(snfe.matchRequest(fctxt), 1);
    fctxt.ipaddress = '8.8.8.8';
    assert.equal(snfe.matchRequest(fctxt), 0);

    // Loopback IP check: 127.0.0.2
    fctxt.setURL('https://loop-test.invalid/a.js');
    fctxt.ipaddress = '127.0.0.2';
    assert.equal(snfe.matchRequest(fctxt), 1);

    // Non-ASCII URL matching (both percent-encoded and raw Unicode tokenization safety)
    fctxt.ipaddress = '';
    fctxt.setURL('https://nonascii.invalid/caf%c3%a9/ad.js');
    assert.equal(snfe.matchRequest(fctxt), 1);
    fctxt.setURL('https://nonascii.invalid/日本語/ad.js');
    assert.equal(snfe.matchRequest(fctxt), 0);

    // Corrupted destHNTrieContainer checksum must make fromSelfie return false
    const selfie = snfe.toSelfie();
    selfie.destHNTrieContainer.checksum = 'corrupted-checksum';
    assert.equal(snfe.fromSelfie(selfie), false);
});

/******************************************************************************/

test('MV3 ubo-parser (built Chromium MV3): mergeDomains preserves exclusions & minimizeRules prunes grandchildren', async t => {
    const parserPath = new URL('../dist/build/uBOLite.chromium/js/ubo-parser.js', import.meta.url);
    if ( existsSync(parserPath) === false ) {
        t.skip('Build artifact not found');
        return;
    }
    const { parseFilters } = await import(parserPath.href);
    const rules = parseFilters([
        '||tracker.invalid^$from=a.example|~sub.a.example',
        '||tracker.invalid^$from=b.example',
    ].join('\n'), { isRegexSupported: () => ({ isSupported: true }) });
    // Rules with different excludedInitiatorDomains must NOT be merged into one rule that drops exclusions
    assert.equal(rules.length, 2);
    const withExcl = rules.find(r => r.condition.excludedInitiatorDomains?.includes('sub.a.example'));
    assert.ok(withExcl !== undefined);
});

/******************************************************************************/

test('MV3 build hygiene, serializer parity, strict-block coalescing & Vietnamese preset', async t => {
    const mv3Dir = new URL('../dist/build/uBOLite.chromium/', import.meta.url);
    const manifestUrl = new URL('manifest.json', mv3Dir);
    if ( existsSync(manifestUrl) === false ) {
        t.skip('Build artifact not found');
        return;
    }
    const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
    const enabledIds = new Set(
        (manifest.declarative_net_request?.rule_resources || [])
            .filter(r => r.enabled)
            .map(r => r.id)
    );
    assert.equal(enabledIds.has('vie-1'), true, 'ABPVN List (vie-1) must be enabled by default');
    assert.equal(enabledIds.has('annoyances-overlays'), true, 'Overlay Notices must be enabled by default');

    const details = JSON.parse(readFileSync(new URL('rulesets/ruleset-details.json', mv3Dir), 'utf8'));
    assert.equal(details.find(r => r.id === 'vie-1')?.enabled, true);
    assert.equal(details.find(r => r.id === 'annoyances-overlays')?.enabled, true);

    // Zero build/debug junk left in unpacked extension folder
    assert.equal(existsSync(new URL('rulesets/debug', mv3Dir)), false, 'rulesets/debug bloat must be stripped');
    assert.equal(existsSync(new URL('log.txt', mv3Dir)), false, 'build log.txt must be stripped');

    // s14e-serializer parity between MV2 source and built MV3
    const srcSerializer = readFileSync(new URL('../src/js/s14e-serializer.js', import.meta.url), 'utf8');
    const mv3Serializer = readFileSync(new URL('lib/s14e-serializer.js', mv3Dir), 'utf8');
    assert.equal(mv3Serializer, srcSerializer, 'built MV3 lib/s14e-serializer.js must match src/js/s14e-serializer.js');

    // Default strictblock rulesets coalesced stay well under 1000-rule regex cap
    const { coalesceStrictBlockRules } = await import('../platform/mv3/extension/js/ruleset-manager.js');
    const combinedStrictRules = [];
    for ( const id of enabledIds ) {
        const sbUrl = new URL(`rulesets/strictblock/${id}.json`, mv3Dir);
        if ( existsSync(sbUrl) ) {
            const parsed = JSON.parse(readFileSync(sbUrl, 'utf8'));
            combinedStrictRules.push(...parsed);
        }
    }
    assert.ok(combinedStrictRules.length > 0, 'expected strictblock rules in default enabled rulesets');
    const coalesced = await coalesceStrictBlockRules(
        combinedStrictRules,
        regex => Promise.resolve(regex.length <= 2048)
    );
    assert.equal(coalesced[0].condition.regexFilter, '^https?://.*');
    assert.ok(coalesced.length < 950, `expected < 950 coalesced strict-block rules, got ${coalesced.length}`);
});

/******************************************************************************/

test('MV3 backup-restore validateBackupObject accepts valid payloads and rejects malformed data', async () => {
    const { validateBackupObject } = await import('../platform/mv3/extension/js/backup-restore.js');

    assert.doesNotThrow(() => validateBackupObject({
        version: '1.0',
        defaultFilteringMode: 2,
        autoReload: true,
        showBlockedCount: true,
        strictBlockMode: true,
        popupBlockMode: true,
        developerMode: false,
        rulesets: [ '+vie-1', '-default' ],
        filteringModes: {
            none: [],
            basic: [],
            optimal: [ 'example.com' ],
            complete: [],
        },
        customFilters: [ [ 'example.com', [ '.ad-banner' ] ] ],
        importedLists: [ 'https://example.com/list.txt' ],
    }));

    // Legacy filteringModes shape remains valid
    assert.doesNotThrow(() => validateBackupObject({
        filteringModes: {
            network: [ 'example.com' ],
            extendedSpecific: [],
            extendedGeneric: [],
        },
    }));

    assert.throws(() => validateBackupObject(null));
    assert.throws(() => validateBackupObject([]));
    assert.throws(() => validateBackupObject({ autoReload: 'yes' }));
    assert.throws(() => validateBackupObject({ rulesets: [ 123 ] }));
    assert.throws(() => validateBackupObject({ rulesets: [ 'no-prefix' ] }));
    assert.throws(() => validateBackupObject({ customFilters: [ 'bad-tuple' ] }));
    assert.throws(() => validateBackupObject({ filteringModes: { unknownMode: [] } }));
});

/******************************************************************************/

test('MV3 ruleset-manager coalesceStrictBlockRules prioritizes domain lists and handles rejection fallback', async () => {
    const { coalesceStrictBlockRules } = await import('../platform/mv3/extension/js/ruleset-manager.js');

    const domainListRule = {
        id: 1,
        priority: 29,
        action: { type: 'redirect', redirect: { regexSubstitution: '/strictblock.html#\\0' } },
        condition: {
            regexFilter: '^https?://.*',
            requestDomains: [ 'a.example', 'b.example' ],
            resourceTypes: [ 'main_frame' ],
        },
    };
    const hostRules = [ 'c.example', 'd.example', 'e.example', 'f.example' ].map((d, i) => ({
        id: 10 + i,
        priority: 29,
        action: { type: 'redirect', redirect: { regexSubstitution: '/strictblock.html#\\0' } },
        condition: {
            regexFilter: `^[^:]+:\\/\\/([^:/]+\\.)?${d.replace('.', '\\.')}.*`,
            resourceTypes: [ 'main_frame' ],
        },
    }));
    const otherRule = {
        id: 99,
        priority: 29,
        action: { type: 'redirect', redirect: { regexSubstitution: '/strictblock.html#\\0' } },
        condition: {
            regexFilter: '^https://bad\\.example/malware/.*',
            resourceTypes: [ 'main_frame' ],
        },
    };

    const coalesced = await coalesceStrictBlockRules(
        [ otherRule, ...hostRules, domainListRule ],
        () => Promise.resolve(true)
    );
    assert.equal(coalesced[0].condition.regexFilter, '^https?://.*');
    assert.equal(coalesced.length, 3);

    // When coalesced regex is rejected by isRegexSupported, fall back to original rules
    const fallback = await coalesceStrictBlockRules(
        [ domainListRule, ...hostRules ],
        regex => Promise.resolve(regex.includes('|') === false)
    );
    assert.equal(fallback.length, 1 + hostRules.length);
});

/******************************************************************************/

test('Firefox build hygiene & presets (built uBlock0.firefox)', t => {
    const ffDir = new URL('../dist/build/uBlock0.firefox/', import.meta.url);
    const manifestUrl = new URL('manifest.json', ffDir);
    if ( existsSync(manifestUrl) === false ) {
        t.skip('Firefox build artifact not found');
        return;
    }
    const manifest = JSON.parse(readFileSync(manifestUrl, 'utf8'));
    const expectedVer = readFileSync(new URL('../dist/version', import.meta.url), 'utf8').trim();
    assert.equal(manifest.version, expectedVer);

    const assetsDev = JSON.parse(readFileSync(new URL('assets/assets.dev.json', ffDir), 'utf8'));
    assert.notEqual(assetsDev['VIE-1']?.off, true, 'VIE-1 must be enabled by default');
    assert.notEqual(assetsDev['easylist-newsletters']?.off, true, 'easylist-newsletters must be enabled by default');
    assert.notEqual(assetsDev['ublock-annoyances']?.off, true, 'ublock-annoyances must be enabled by default');
    assert.equal(existsSync(new URL('css/fonts/Metropolis', ffDir)), false, 'Metropolis font must not be packaged');
});

/******************************************************************************/

test('Locale integrity across all 71 MV3 & 71 MV2 languages', () => {
    const checks = [
        [ '../platform/mv3/extension/_locales/', 'uZero MV3', [
            'firstRunTitle', 'firstRunDesc', 'firstRunDismiss', 'sandboxUndoTip', 'sandboxRedoTip',
            'sandboxToggleCommentTip', 'developUnsavedConfirm', 'importInvalidUrl', 'searchNoMatch',
            'customFiltersImportNoValid', 'popupToolRestricted', 'backupSuccess', 'restoreError',
            'restoreFromFileConfirm', 'restoreSuccess', 'matchedRulesPageName', 'loggerReloadTip',
            'matchedRulesEmpty', 'popupTipMatchedRules',
        ] ],
        [ '../src/_locales/', 'uZero', [
            'popupTipRefresh', 'noDashboardNotice', 'settingsThemeAuto', 'settingsThemeLight', 'settingsThemeDark',
        ] ],
    ];

    for ( const [ relDir, expectedName, requiredNewKeys ] of checks ) {
        const dirUrl = new URL(relDir, import.meta.url);
        const langs = readdirSync(dirUrl);
        assert.equal(langs.length, 71, `${relDir} must have 71 locales`);
        for ( const lang of langs ) {
            const data = JSON.parse(readFileSync(new URL(`${lang}/messages.json`, dirUrl), 'utf8'));
            assert.equal(data.extName?.message, expectedName, `${relDir}${lang} extName mismatch`);
            if ( data.dashboardName ) {
                assert.ok(data.dashboardName.message.includes(expectedName), `${relDir}${lang} dashboardName mismatch`);
            }
            for ( const [ key, entry ] of Object.entries(data) ) {
                if ( typeof entry?.message === 'string' ) {
                    assert.equal(/<b>[^<]*<b>/.test(entry.message), false, `${relDir}${lang}.${key} has unclosed <b>`);
                }
            }
            if ( lang === 'en' || lang === 'vi' ) {
                for ( const key of requiredNewKeys ) {
                    assert.ok(data[key]?.message, `${relDir}${lang} missing required key: ${key}`);
                }
            }
        }
    }
});
