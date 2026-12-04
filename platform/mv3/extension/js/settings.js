/*******************************************************************************

    uBlock Origin Lite - a comprehensive, MV3-compliant content blocker
    Copyright (C) 2014-present Raymond Hill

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

import { browser, i18n, sendMessage } from './ext.js';
import { dom, qs$ } from './dom.js';
import { hashFromIterable, paneReady } from './dashboard.js';
import { renderFilterLists } from './filter-lists.js';

/******************************************************************************/

function renderAdminRules() {
    const { disabledFeatures: forbid = [] } = self.cachedRulesetData;
    if ( forbid.length === 0 ) { return; }
    dom.body.dataset.forbid = forbid.join(' ');
    if ( forbid.includes('dashboard') ) {
        dom.body.dataset.pane = 'about';
    }
}

/******************************************************************************/

function renderWidgets() {
    const data = self.cachedRulesetData;
    if ( data.firstRun ) {
        dom.cl.add(dom.body, 'firstRun');
    }

    renderDefaultMode();

    qs$('#autoReload input[type="checkbox"]').checked = data.autoReload;

    {
        const input = qs$('#showBlockedCount input[type="checkbox"]');
        if ( data.canShowBlockedCount ) {
            input.checked = data.showBlockedCount;
        } else {
            input.checked = false;
            dom.attr(input, 'disabled', '');
        }
    }

    {
        const input = qs$('#strictBlockMode input[type="checkbox"]');
        const canStrictBlock = data.hasOmnipotence;
        input.checked = canStrictBlock && data.strictBlockMode;
        dom.attr(input, 'disabled', canStrictBlock ? null : '');
    }

    {
        const input = qs$('#popupBlockMode input[type="checkbox"]');
        input.checked = data.popupBlockMode;
    }

    {
        const state = Boolean(data.developerMode) &&
            data.disabledFeatures?.includes('develop') !== true;
        dom.body.dataset.develop = `${state}`;
        if ( state === false && dom.body.dataset.pane === 'develop' ) {
            dom.body.dataset.pane = 'settings';
        }
        dom.prop('#developerMode input[type="checkbox"]', 'checked', state);
    }
}

/******************************************************************************/

function renderDefaultMode() {
    const defaultLevel = self.cachedRulesetData.defaultFilteringMode;
    if ( defaultLevel !== 0 ) {
        qs$(`.filteringModeCard input[type="radio"][value="${defaultLevel}"]`).checked = true;
    } else {
        dom.prop('.filteringModeCard input[type="radio"]', 'checked', false);
    }
}

/******************************************************************************/

async function onFilteringModeChange(ev) {
    const input = ev.target;
    const newLevel = parseInt(input.value, 10);
    const data = self.cachedRulesetData;

    switch ( newLevel ) {
    case 1: {
        const actualLevel = await sendMessage({
            what: 'setDefaultFilteringMode',
            level: newLevel,
        });
        data.defaultFilteringMode = actualLevel;
        break;
    }
    case 2:
    case 3: {
        const granted = await browser.permissions.request({
            origins: [ '<all_urls>' ],
        });
        if ( granted ) {
            const actualLevel = await sendMessage({
                what: 'setDefaultFilteringMode',
                level: newLevel,
            });
            data.defaultFilteringMode = actualLevel;
            data.hasOmnipotence = true;
        }
        break;
    }
    default:
        break;
    }
    renderWidgets();
}

dom.on('#defaultFilteringMode',
    'change',
    '.filteringModeCard input[type="radio"]',
    ev => { onFilteringModeChange(ev); }
);

/******************************************************************************/

function showSettingsStatus(message, isError = false) {
    const banner = qs$('#settingsStatus');
    if ( banner === null ) { return; }
    if ( !message ) {
        banner.textContent = '';
        banner.hidden = true;
        dom.cl.remove(banner, 'error', 'success');
        return;
    }
    banner.textContent = message;
    dom.cl.toggle(banner, 'error', isError);
    dom.cl.toggle(banner, 'success', isError === false);
    banner.hidden = false;
}

async function backupSettings() {
    showSettingsStatus('');
    try {
        const api = await import('./backup-restore.js');
        const data = await api.backupToObject(self.cachedRulesetData);
        if ( data instanceof Object === false ) { return; }
        const json = JSON.stringify(data, null, 2) + '\n';
        const a = document.createElement('a');
        a.href = `data:text/plain;charset=utf-8,${encodeURIComponent(json)}`;
        dom.attr(a, 'download', 'my-uzero-settings.json');
        dom.attr(a, 'type', 'application/json');
        a.click();
        showSettingsStatus(i18n.getMessage('backupSuccess') || 'Settings backed up.');
    } catch (reason) {
        console.error(reason);
        showSettingsStatus(reason?.message || 'Failed to back up settings.', true);
    }
}

async function restoreSettings() {
    showSettingsStatus('');
    const promise = new Promise((resolve, reject) => {
        const input = qs$('section[data-pane="settings"] input[type="file"]');
        input.onchange = ev => {
            input.onchange = null;
            input.oncancel = null;
            const file = ev.target.files[0];
            if ( file === undefined || file.name === '' ) { return resolve(false); }
            const fr = new FileReader();
            fr.onerror = ( ) => {
                fr.onload = null;
                fr.onerror = null;
                reject(new Error(i18n.getMessage('restoreError') || 'Failed to read backup file.'));
            };
            fr.onload = async ( ) => {
                fr.onload = null;
                fr.onerror = null;
                if ( typeof fr.result !== 'string' ) {
                    return reject(new Error(i18n.getMessage('restoreError') || 'Invalid backup file.'));
                }
                let data;
                try {
                    data = JSON.parse(fr.result);
                } catch {
                    return reject(new Error(i18n.getMessage('restoreError') || 'Invalid JSON in backup file.'));
                }
                try {
                    const api = await import('./backup-restore.js');
                    api.validateBackupObject(data);
                    const confirmMsg = i18n.getMessage('restoreFromFileConfirm') ||
                        'All your current settings will be replaced with this backup. Continue?';
                    if ( self.confirm(confirmMsg) !== true ) {
                        return resolve(false);
                    }
                    dom.cl.add(dom.body, 'busy');
                    await api.restoreFromObject(data);
                    resolve(true);
                } catch (reason) {
                    reject(reason);
                }
            };
            fr.readAsText(file);
        };
        input.oncancel = ( ) => {
            input.onchange = null;
            input.oncancel = null;
            resolve(false);
        };
        // Reset to empty string, this will ensure a change event is properly
        // triggered if the user pick a file, even if it's the same as the last
        // one picked.
        input.value = '';
        input.click();
    });
    try {
        const restored = await promise;
        if ( restored ) {
            showSettingsStatus(i18n.getMessage('restoreSuccess') || 'Settings restored successfully.');
        }
    } catch (reason) {
        console.error(reason);
        showSettingsStatus(
            reason?.message || i18n.getMessage('restoreError') || 'Failed to restore settings.',
            true
        );
    } finally {
        dom.cl.remove(dom.body, 'busy');
    }
}

async function resetSettings() {
    showSettingsStatus('');
    const response = self.confirm(i18n.getMessage('resetToDefaultConfirm'));
    if ( response !== true ) { return; }
    dom.cl.add(dom.body, 'busy');
    try {
        const api = await import('./backup-restore.js');
        await api.restoreFromObject({});
        showSettingsStatus(i18n.getMessage('restoreSuccess') || 'Settings reset to default.');
    } catch (reason) {
        console.error(reason);
        showSettingsStatus(
            reason?.message || i18n.getMessage('restoreError') || 'Failed to reset settings.',
            true
        );
    } finally {
        dom.cl.remove(dom.body, 'busy');
    }
}

/******************************************************************************/

dom.on('#autoReload input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setAutoReload',
        state: ev.target.checked,
    });
});

dom.on('#showBlockedCount input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setShowBlockedCount',
        state: ev.target.checked,
    });
});

dom.on('#strictBlockMode input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setStrictBlockMode',
        state: ev.target.checked,
    });
});

dom.on('#popupBlockMode input[type="checkbox"]', 'change', ev => {
    sendMessage({
        what: 'setPopupBlockMode',
        state: ev.target.checked,
    });
});

dom.on('#developerMode input[type="checkbox"]', 'change', ev => {
    const state = ev.target.checked;
    sendMessage({ what: 'setDeveloperMode', state });
    dom.body.dataset.develop = `${state}`;
    if ( state === false && dom.body.dataset.pane === 'develop' ) {
        dom.body.dataset.pane = 'settings';
    }
});

dom.on('section[data-pane="settings"] button:has([data-i18n="backupButton"])', 'click', ( ) => {
    backupSettings();
});

dom.on('section[data-pane="settings"] button:has([data-i18n="restoreButton"])', 'click', ( ) => {
    restoreSettings();
});

dom.on('section[data-pane="settings"] button:has([data-i18n="resetToDefaultButton"])', 'click', ( ) => {
    resetSettings();
});

dom.on('#dismissFirstRun', 'click', ( ) => {
    self.cachedRulesetData.firstRun = false;
    dom.cl.remove(dom.body, 'firstRun');
});

/******************************************************************************/

function listen() {
    const bc = new self.BroadcastChannel('uBOL');
    bc.onmessage = listen.onmessage;
}

listen.onmessage = ev => {
    const message = ev.data;
    if ( message instanceof Object === false ) { return; }
    const local = self.cachedRulesetData;
    let render = false;
    let renderLists = false;

    if ( message.hasOmnipotence !== undefined ) {
        if ( message.hasOmnipotence !== local.hasOmnipotence ) {
            local.hasOmnipotence = message.hasOmnipotence;
            render = true;
        }
    }

    if ( message.defaultFilteringMode !== undefined ) {
        if ( message.defaultFilteringMode !== local.defaultFilteringMode ) {
            local.defaultFilteringMode = message.defaultFilteringMode;
            render = true;
        }
    }

    if ( message.autoReload !== undefined ) {
        if ( message.autoReload !== local.autoReload ) {
            local.autoReload = message.autoReload;
            render = true;
        }
    }

    if ( message.showBlockedCount !== undefined ) {
        if ( message.showBlockedCount !== local.showBlockedCount ) {
            local.showBlockedCount = message.showBlockedCount;
            render = true;
        }
    }

    if ( message.strictBlockMode !== undefined ) {
        if ( message.strictBlockMode !== local.strictBlockMode ) {
            local.strictBlockMode = message.strictBlockMode;
            render = true;
        }
    }

    if ( message.popupBlockMode !== undefined ) {
        if ( message.popupBlockMode !== local.popupBlockMode ) {
            local.popupBlockMode = message.popupBlockMode;
            render = true;
        }
    }

    if ( message.developerMode !== undefined ) {
        if ( message.developerMode !== local.developerMode ) {
            local.developerMode = message.developerMode;
            render = true;
        }
    }

    if ( message.adminRulesets !== undefined ) {
        if ( hashFromIterable(message.adminRulesets) !== hashFromIterable(local.adminRulesets) ) {
            local.adminRulesets = message.adminRulesets;
            renderLists = true;
        }
    }

    if ( message.enabledRulesets !== undefined ) {
        local.enabledRulesets = message.enabledRulesets;
        renderLists = true;
    }

    if ( render ) {
        renderWidgets();
    }
    if ( renderLists ) {
        renderFilterLists(true);
    }
};

/******************************************************************************/

self.cachedRulesetData = {};

Promise.all([
    sendMessage({ what: 'getOptionsPageData' }),
    paneReady,
]).then(([ data ]) => {
    if ( !data ) {
        dom.cl.remove(dom.body, 'loading');
        showSettingsStatus(
            i18n.getMessage('restoreError') || 'Unable to load extension settings.',
            true
        );
        return;
    }
    self.cachedRulesetData = data;
    const supports = [];
    if ( data.supportsUserScripts ) {
        supports.push('user-scripts');
    }
    if ( data.supportsCompiledFilters ) {
        supports.push('compiled-filters');
    }
    dom.body.dataset.supports = supports.join(' ');
    try {
        renderAdminRules();
        renderWidgets();
    } catch(reason) {
        console.error(reason);
    } finally {
        dom.cl.remove(dom.body, 'loading');
    }
    listen();
}).catch(reason => {
    console.error(reason);
    dom.cl.remove(dom.body, 'loading');
    showSettingsStatus(
        reason?.message || 'Unable to load extension settings.',
        true
    );
});

/******************************************************************************/
