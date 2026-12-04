/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2022-present Raymond Hill

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program.  If not, see {http://www.gnu.org/licenses/}.

    Home: https://github.com/gorhill/uBlock
*/

import {
    addImportedLists,
    getImportedLists,
    removeImportedLists,
} from './imported-lists.js';

import {
    localRead, localRemove, localWrite,
    runtime,
    sendMessage,
} from './ext.js';

/******************************************************************************/

export async function backupToObject(currentConfig) {
    const out = {};
    const manifest = runtime.getManifest();
    out.version = manifest.versionName ?? manifest.version;
    const [
        defaultConfig,
        sandboxFilters,
    ] = await Promise.all([
        sendMessage({ what: 'getDefaultConfig' }),
        sendMessage({ what: 'getSandboxFilters' }).then(a => a?.trim() ?? ''),
    ]);
    if ( currentConfig.autoReload !== defaultConfig.autoReload ) {
        out.autoReload = currentConfig.autoReload;
    }
    if ( currentConfig.developerMode !== defaultConfig.developerMode ) {
        out.developerMode = currentConfig.developerMode;
    }
    if ( currentConfig.popupBlockMode !== defaultConfig.popupBlockMode ) {
        out.popupBlockMode = currentConfig.popupBlockMode;
    }
    if ( currentConfig.showBlockedCount !== defaultConfig.showBlockedCount ) {
        out.showBlockedCount = currentConfig.showBlockedCount;
    }
    if ( currentConfig.strictBlockMode !== defaultConfig.strictBlockMode ) {
        out.strictBlockMode = currentConfig.strictBlockMode;
    }
    const { enabledRulesets } = currentConfig;
    const customRulesets = [];
    for ( const id of enabledRulesets ) {
        if ( defaultConfig.rulesets.includes(id) ) { continue; }
        customRulesets.push(`+${id}`);
    }
    for ( const id of defaultConfig.rulesets ) {
        if ( enabledRulesets.includes(id) ) { continue; }
        customRulesets.push(`-${id}`);
    }
    if ( customRulesets.length !== 0 ) {
        out.rulesets = customRulesets;
    }
    out.filteringModes = await sendMessage({ what: 'getFilteringModeDetails' });
    const customFilters = await sendMessage({ what: 'getAllCustomFilters' });
    if ( customFilters.length !== 0 ) {
        out.customFilters = customFilters;
    }
    if ( sandboxFilters !== '' ) {
        out.sandboxFilters = sandboxFilters.split('\n');
    }
    const dnrRules = await localRead('userDnrRules');
    if ( typeof dnrRules === 'string' && dnrRules.length !== 0 ) {
        out.dnrRules = dnrRules.split(/\n+/);
    }
    return out;
}

/******************************************************************************/

const VALID_FILTERING_MODES = new Set([
    'none', 'basic', 'optimal', 'complete',
    'network', 'extendedSpecific', 'extendedGeneric',
]);

const BOOLEAN_CONFIG_KEYS = [
    'autoReload',
    'showBlockedCount',
    'developerMode',
    'strictBlockMode',
    'popupBlockMode',
];

const STRING_ARRAY_KEYS = [
    'cosmeticFilters',
    'sandboxFilters',
    'dnrRules',
];

const isStringArray = value =>
    Array.isArray(value) && value.every(item => typeof item === 'string');

export function validateBackupObject(targetConfig) {
    if (
        targetConfig === null ||
        typeof targetConfig !== 'object' ||
        Array.isArray(targetConfig)
    ) {
        throw new Error('Invalid backup data: expected JSON object.');
    }
    for ( const key of BOOLEAN_CONFIG_KEYS ) {
        if ( targetConfig[key] !== undefined && typeof targetConfig[key] !== 'boolean' ) {
            throw new Error(`Invalid backup data: "${key}" must be a boolean.`);
        }
    }
    if ( targetConfig.rulesets !== undefined ) {
        if (
            Array.isArray(targetConfig.rulesets) === false ||
            targetConfig.rulesets.every(e =>
                typeof e === 'string' &&
                e.length > 1 &&
                (e.charCodeAt(0) === 0x2B /* '+' */ || e.charCodeAt(0) === 0x2D /* '-' */)
            ) === false
        ) {
            throw new Error('Invalid backup data: "rulesets" must be an array of +id/-id strings.');
        }
    }
    if ( targetConfig.filteringModes !== undefined ) {
        const modes = targetConfig.filteringModes;
        if ( modes === null || typeof modes !== 'object' || Array.isArray(modes) ) {
            throw new Error('Invalid backup data: "filteringModes" must be an object.');
        }
        for ( const [ key, value ] of Object.entries(modes) ) {
            if ( VALID_FILTERING_MODES.has(key) === false ) {
                throw new Error(`Invalid backup data: unknown filtering mode "${key}".`);
            }
            if ( isStringArray(value) === false ) {
                throw new Error(`Invalid backup data: "filteringModes.${key}" must be a string array.`);
            }
        }
    }
    for ( const key of STRING_ARRAY_KEYS ) {
        if ( targetConfig[key] !== undefined && isStringArray(targetConfig[key]) === false ) {
            throw new Error(`Invalid backup data: "${key}" must be a string array.`);
        }
    }
    if ( targetConfig.customFilters !== undefined ) {
        if (
            Array.isArray(targetConfig.customFilters) === false ||
            targetConfig.customFilters.every(entry =>
                Array.isArray(entry) &&
                entry.length === 2 &&
                typeof entry[0] === 'string' &&
                isStringArray(entry[1])
            ) === false
        ) {
            throw new Error('Invalid backup data: "customFilters" has invalid entries.');
        }
    }
    return true;
}

export async function restoreFromObject(targetConfig) {
    validateBackupObject(targetConfig);
    const defaultConfig = await sendMessage({ what: 'getDefaultConfig' });

    await sendMessage({
        what: 'setAutoReload',
        state: targetConfig.autoReload ?? defaultConfig.autoReload
    });

    await sendMessage({
        what: 'setShowBlockedCount',
        state: targetConfig.showBlockedCount ?? defaultConfig.showBlockedCount
    });

    await sendMessage({
        what: 'setDeveloperMode',
        state: targetConfig.developerMode ?? defaultConfig.developerMode
    });

    await sendMessage({
        what: 'setStrictBlockMode',
        state: targetConfig.strictBlockMode ?? defaultConfig.strictBlockMode
    });

    await sendMessage({
        what: 'setPopupBlockMode',
        state: targetConfig.popupBlockMode ?? defaultConfig.popupBlockMode
    });

    const enabledRulesets = defaultConfig.rulesets.slice();
    for ( const entry of targetConfig.rulesets || [] ) {
        const id = entry.slice(1);
        if ( entry.startsWith('+') ) {
            if ( enabledRulesets.includes(id) ) { continue; }
            enabledRulesets.push(id);
        } else if ( entry.startsWith('-') ) {
            const i = enabledRulesets.indexOf(id);
            if ( i === -1 ) { continue; }
            enabledRulesets.splice(i, 1);
        }
    }
    const importedLists = await getImportedLists();
    const importedListIds = importedLists.map(a => a.id);
    const reImport = /^https?:\/\/\S+/;
    const importedListsToAdd = enabledRulesets.filter(a =>
        reImport.test(a) && importedListIds.includes(a) === false
    );
    const importedListsToRemove = importedListIds.filter(a =>
        enabledRulesets.includes(a) === false
    );
    if ( importedListsToRemove.length ) {
        await removeImportedLists(importedListsToRemove);
    }
    if ( importedListsToAdd.length ) {
        await addImportedLists(importedListsToAdd);
    }
    await sendMessage({
        what: 'applyRulesets',
        enabledRulesets: Array.from(enabledRulesets),
    });

    await sendMessage({
        what: 'setFilteringModeDetails',
        modes: targetConfig.filteringModes ?? defaultConfig.filteringModes,
    });

    await sendMessage({ what: 'removeAllCustomFilters', hostname: '*' });
    const cosmeticFilters = targetConfig.cosmeticFilters;
    if ( Array.isArray(cosmeticFilters) ) {
        const hostnameMap = new Map();
        for ( const line of cosmeticFilters ) {
            const i = line.indexOf('##');
            if ( i === -1 ) { continue; }
            const hostname = line.slice(0, i);
            if ( hostname === '' ) { continue; }
            const selector = line.slice(i+2);
            if ( selector === '' ) { continue; }
            const selectors = hostnameMap.get(hostname) || [];
            if ( selectors.length === 0 ) {
                hostnameMap.set(hostname, selectors);
            }
            selectors.push(selector);
        }
        if ( hostnameMap.size !== 0 ) {
            await sendMessage({ what: 'addManyCustomFilters',
                entries: Array.from(hostnameMap),
            });
        }
    }
    const customFilters = [];
    const sandboxFilters = [];
    for ( const [ hn, beforeSelectors ] of targetConfig.customFilters ?? [] ) {
        const afterSelectors = [];
        for ( const selector of beforeSelectors ) {
            if ( selector.startsWith('+js') ) {
                sandboxFilters.push(`${hn}##${selector}`);
            } else {
                afterSelectors.push(selector);
            }
        }
        if ( afterSelectors.length ) {
            customFilters.push([ hn, afterSelectors ]);
        }
    }
    if ( customFilters.length ) {
        await sendMessage({ what: 'addManyCustomFilters',
            entries: customFilters,
        });
    }
    if ( targetConfig.sandboxFilters ) {
        sandboxFilters.push('', targetConfig.sandboxFilters.join('\n'));
    }
    await sendMessage({ what: 'setSandboxFilters',
        text: sandboxFilters.join('\n'),
    });

    const dnrRules = targetConfig.dnrRules ?? [];
    if ( dnrRules.length !== 0 ) {
        await localWrite('userDnrRules', dnrRules.join('\n'));
    } else {
        await localRemove('userDnrRules');
    }
    await sendMessage({ what: 'updateUserDnrRules' });

}
