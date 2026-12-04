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

import { browser, runtime, sendMessage } from './ext.js';
import { dom, qs$, qsa$ } from './dom.js';
import { i18n$ } from './i18n.js';
import punycode from './punycode.js';

/******************************************************************************/

const popupPanelData = {};
const  currentTab = {};
const tabURL = new URL(runtime.getURL('/'));

/******************************************************************************/

function renderAdminRules() {
    const { disabledFeatures: forbid = [] } = popupPanelData;
    if ( forbid.length === 0 ) { return; }
    dom.body.dataset.forbid = forbid.join(' ');
}

/******************************************************************************/

const BLOCKING_MODE_MAX = 3;

async function setFilteringMode(level, commit = false) {
    const modeSlider = qs$('.filteringModeSlider');
    modeSlider.dataset.level = level;
    for ( const span of qsa$('.filteringModeSlider span[data-level]') ) {
        const isSelected = parseInt(span.dataset.level, 10) === level;
        dom.attr(span, 'aria-checked', isSelected ? 'true' : 'false');
        dom.attr(span, 'tabindex', isSelected ? '0' : '-1');
    }
    if ( qs$('.filteringModeSlider.moving') === null ) {
        dom.text(
            '#filteringModeText .modeValue > span:nth-of-type(1)',
            i18n$(`filteringMode${level}Name`)
        );
    }
    if ( commit !== true ) { return; }
    dom.cl.add(dom.body, 'busy');
    await commitFilteringMode();
    dom.cl.remove(dom.body, 'busy');
}

async function commitFilteringMode() {
    if ( tabURL.hostname === '' ) { return; }
    const targetHostname = tabURL.hostname;
    const modeSlider = qs$('.filteringModeSlider');
    const afterLevel = parseInt(modeSlider.dataset.level, 10);
    const beforeLevel = parseInt(modeSlider.dataset.levelBefore, 10);
    if ( afterLevel > 1 ) {
        if ( beforeLevel <= 1 ) {
            sendMessage({
                what: 'setPendingFilteringMode',
                tabId: currentTab.id,
                url: tabURL.href,
                hostname: targetHostname,
                beforeLevel,
                afterLevel,
            });
        }
        const isIP = RE_IPV4.test(targetHostname) || targetHostname.includes(':');
        const originPattern = isIP
            ? `*://${targetHostname}/*`
            : `*://*.${targetHostname}/*`;
        let granted = false;
        try {
            granted = await browser.permissions.request({
                origins: [ originPattern ],
            });
        } catch {
        }
        if ( granted !== true ) {
            setFilteringMode(beforeLevel);
            return;
        }
    }
    dom.text(
        '#filteringModeText .modeValue > span:nth-of-type(1)',
        i18n$(`filteringMode${afterLevel}Name`)
    );
    const actualLevel = await sendMessage({
        what: 'setFilteringMode',
        hostname: targetHostname,
        level: afterLevel,
    });
    if ( typeof actualLevel === 'number' ) {
        popupPanelData.level = actualLevel;
    }
    if ( actualLevel !== afterLevel ) {
        setFilteringMode(actualLevel);
    }
    if ( actualLevel !== beforeLevel && popupPanelData.autoReload ) {
        const justReload = tabURL.href === currentTab.url;
        self.setTimeout(( ) => {
            if ( justReload ) {
                browser.tabs.reload(currentTab.id);
            } else {
                browser.tabs.update(currentTab.id, { url: tabURL.href });
            }
        }, 437);
    }
}

{
    let mx0 = 0;
    let mx1 = 0;
    let l0 = 0;
    let lMax = 0;
    let timer;

    const move = ( ) => {
        timer = undefined;
        const l1 = Math.min(Math.max(l0 + mx1 - mx0, 0), lMax);
        let level = Math.round(l1 * BLOCKING_MODE_MAX / lMax);
        if ( qs$('body[dir="rtl"]') !== null ) {
            level = BLOCKING_MODE_MAX - level;
        }
        const modeSlider = qs$('.filteringModeSlider');
        if ( `${level}` === modeSlider.dataset.level ) { return; }
        dom.text(
            '#filteringModeText .modeValue > span:nth-of-type(2)',
            i18n$(`filteringMode${level}Name`)
        );
        setFilteringMode(level);
    };

    const moveAsync = ev => {
        mx1 = ev.pageX;
        if ( timer !== undefined ) { return; }
        timer = self.requestAnimationFrame(move);
    };

    const stop = ev => {
        if ( ev && ev.button !== undefined && ev.button !== 0 ) { return; }
        const modeSlider = qs$('.filteringModeSlider');
        if ( dom.cl.has(modeSlider, 'moving') === false ) { return; }
        dom.cl.remove(modeSlider, 'moving');
        self.removeEventListener('mousemove', moveAsync, { capture: true });
        self.removeEventListener('mouseup', stop, { capture: true });
        self.removeEventListener('blur', stop);
        dom.text('#filteringModeText .modeValue > span:nth-of-type(2)', '');
        commitFilteringMode();
        ev?.stopPropagation?.();
        ev?.preventDefault?.();
        if ( timer !== undefined ) {
            self.cancelAnimationFrame(timer);
            timer = undefined;
        }
    };

    const startSliding = ev => {
        if ( ev.button !== 0 ) { return; }
        const modeButton = qs$('.filteringModeButton');
        if ( ev.currentTarget !== modeButton ) { return; }
        const modeSlider = qs$('.filteringModeSlider');
        if ( dom.cl.has(modeSlider, 'moving') ) { return; }
        modeSlider.dataset.levelBefore = modeSlider.dataset.level;
        mx0 = ev.pageX;
        const buttonRect = modeButton.getBoundingClientRect();
        const sliderRect = modeSlider.getBoundingClientRect();
        l0 = buttonRect.left - sliderRect.left;
        lMax = sliderRect.width - buttonRect.width;
        dom.cl.add(modeSlider, 'moving');
        self.addEventListener('mousemove', moveAsync, { capture: true });
        self.addEventListener('mouseup', stop, { capture: true });
        self.addEventListener('blur', stop);
        ev.stopPropagation();
        ev.preventDefault();
    };

    dom.on('.filteringModeButton', 'mousedown', startSliding);
}

dom.on(
    '.filteringModeSlider',
    'click',
    '.filteringModeSlider span[data-level]',
    ev => {
        const modeSlider = qs$('.filteringModeSlider');
        modeSlider.dataset.levelBefore = modeSlider.dataset.level;
        const span = ev.target;
        const level = parseInt(span.dataset.level, 10);
        setFilteringMode(level, true);
    }
);

dom.on('.filteringModeSlider', 'keydown', ev => {
    if ( dom.cl.has(dom.body, 'nodata') ) { return; }
    if ( dom.body.dataset.forbid?.includes('filteringMode') ) { return; }
    const isRTL = qs$('body[dir="rtl"]') !== null;
    const modeSlider = qs$('.filteringModeSlider');
    const current = parseInt(modeSlider.dataset.level, 10) || 0;
    let next = current;
    switch ( ev.key ) {
    case 'ArrowLeft':
        next = isRTL ? current + 1 : current - 1;
        break;
    case 'ArrowRight':
        next = isRTL ? current - 1 : current + 1;
        break;
    case 'Home':
        next = 0;
        break;
    case 'End':
        next = BLOCKING_MODE_MAX;
        break;
    case 'Enter':
    case ' ': {
        const targetLevel = parseInt(ev.target?.dataset?.level, 10);
        if ( Number.isNaN(targetLevel) ) { return; }
        ev.preventDefault();
        modeSlider.dataset.levelBefore = modeSlider.dataset.level;
        setFilteringMode(targetLevel, true);
        return;
    }
    default:
        return;
    }
    ev.preventDefault();
    next = Math.min(Math.max(next, 0), BLOCKING_MODE_MAX);
    if ( next === current ) { return; }
    modeSlider.dataset.levelBefore = modeSlider.dataset.level;
    const nextSpan = qs$(`.filteringModeSlider span[data-level="${next}"]`);
    nextSpan?.focus();
    setFilteringMode(next, true);
});

if ( dom.cl.has(dom.html, 'mobile') === false ) {
    dom.on('.filteringModeSlider',
        'mouseenter',
        '.filteringModeSlider span[data-level]',
        ev => {
            const span = ev.target;
            const level = parseInt(span.dataset.level, 10);
            dom.text('#filteringModeText .modeValue > span:nth-of-type(2)',
                i18n$(`filteringMode${level}Name`)
            );
        }
    );

    dom.on('.filteringModeSlider',
        'mouseleave',
        '.filteringModeSlider span[data-level]',
        ( ) => {
            dom.text('#filteringModeText .modeValue > span:nth-of-type(2)', '');
        }
    );
}

/******************************************************************************/

function onToolActivate(selector, handler) {
    dom.on(selector, 'click', ev => {
        if ( ev.button !== 0 ) { return; }
        handler(ev);
    });
    dom.on(selector, 'keydown', ev => {
        if ( ev.key !== 'Enter' && ev.key !== ' ' ) { return; }
        ev.preventDefault();
        handler(ev);
    });
}

async function runTabScript(files) {
    if ( browser.scripting === undefined ) { return; }
    try {
        await browser.scripting.executeScript({
            files,
            target: { tabId: currentTab.id },
        });
        self.close();
    } catch {
        const el = qs$('#toolError');
        if ( el ) {
            el.textContent = i18n$('popupToolRestricted') ||
                'This tool cannot run on restricted browser pages.';
            el.hidden = false;
        }
    }
}

/******************************************************************************/

onToolActivate('#gotoMatchedRules', ( ) => {
    sendMessage({
        what: 'showMatchedRules',
        tabId: currentTab.id,
    });
});

/******************************************************************************/

onToolActivate('#gotoReport', ( ) => {
    let url;
    try {
        url = new URL(currentTab.url);
    } catch {
    }
    if ( url === undefined ) { return; }
    const reportURL = new URL(runtime.getURL('/report.html'));
    reportURL.searchParams.set('tabid', currentTab.id);
    reportURL.searchParams.set('url', tabURL.href);
    reportURL.searchParams.set('mode', popupPanelData.level);
    sendMessage({
        what: 'gotoURL',
        url: `${reportURL.pathname}${reportURL.search}`,
    });
});

/******************************************************************************/

onToolActivate('#gotoDashboard', ( ) => {
    runtime.openOptionsPage();
});

/******************************************************************************/

onToolActivate('#gotoZapper', ( ) => {
    runTabScript([ '/js/scripting/tool-overlay.js', '/js/scripting/zapper.js' ]);
});

/******************************************************************************/

onToolActivate('#gotoPicker', ( ) => {
    runTabScript([
        '/js/scripting/css-procedural-api.js',
        '/js/scripting/tool-overlay.js',
        '/js/scripting/picker.js',
    ]);
});

/******************************************************************************/

onToolActivate('#gotoUnpicker', ( ) => {
    runTabScript([
        '/js/scripting/css-procedural-api.js',
        '/js/scripting/tool-overlay.js',
        '/js/scripting/unpicker.js',
    ]);
});

/******************************************************************************/

const MULTI_PART_SUFFIXES = new Set([
    'ac.uk', 'co.uk', 'gov.uk', 'ltd.uk', 'me.uk', 'net.uk', 'org.uk', 'plc.uk', 'sch.uk',
    'ac.vn', 'biz.vn', 'com.vn', 'edu.vn', 'gov.vn', 'health.vn', 'info.vn', 'int.vn', 'name.vn', 'net.vn', 'org.vn', 'pro.vn',
    'asn.au', 'com.au', 'edu.au', 'gov.au', 'id.au', 'net.au', 'org.au',
    'ac.jp', 'ad.jp', 'co.jp', 'ed.jp', 'go.jp', 'gr.jp', 'lg.jp', 'ne.jp', 'or.jp',
    'ac.kr', 'co.kr', 'go.kr', 'ne.kr', 'or.kr', 're.kr',
    'com.br', 'net.br', 'org.br', 'gov.br',
    'com.cn', 'edu.cn', 'gov.cn', 'net.cn', 'org.cn',
    'com.hk', 'edu.hk', 'gov.hk', 'net.hk', 'org.hk',
    'com.mx', 'gob.mx', 'org.mx',
    'com.my', 'edu.my', 'gov.my', 'net.my', 'org.my',
    'co.in', 'firm.in', 'gen.in', 'ind.in', 'net.in', 'org.in',
    'co.id', 'go.id', 'or.id', 'web.id',
    'co.nz', 'govt.nz', 'net.nz', 'org.nz',
    'com.ph', 'gov.ph', 'net.ph', 'org.ph',
    'com.sg', 'edu.sg', 'gov.sg', 'net.sg', 'org.sg',
    'ac.th', 'co.th', 'go.th', 'in.th', 'net.th', 'or.th',
    'com.tr', 'gen.tr', 'gov.tr', 'net.tr', 'org.tr',
    'com.tw', 'edu.tw', 'gov.tw', 'idv.tw', 'net.tw', 'org.tw',
    'co.za', 'gov.za', 'net.za', 'org.za',
]);

const RE_IPV4 = /^\d{1,3}(?:\.\d{1,3}){3}$/;

function splitHostname(hn) {
    if (
        typeof hn !== 'string' ||
        hn === '' ||
        RE_IPV4.test(hn) ||
        hn.includes(':')
    ) {
        return [ '', hn || '' ];
    }
    const parts = hn.split('.');
    if ( parts.length <= 2 ) {
        return [ '', hn ];
    }
    const tail2 = `${parts.at(-2)}.${parts.at(-1)}`;
    const domCount = MULTI_PART_SUFFIXES.has(tail2) && parts.length >= 3 ? 3 : 2;
    if ( parts.length <= domCount ) {
        return [ '', hn ];
    }
    return [
        `${parts.slice(0, -domCount).join('.')}.`,
        parts.slice(-domCount).join('.'),
    ];
}

async function init() {
    const [ tab ] = await browser.tabs.query({
        active: true,
        currentWindow: true,
    });
    if ( tab instanceof Object === false ) { return false; }
    Object.assign(currentTab, tab);

    let url;
    try {
        const strictBlockURL = runtime.getURL('/strictblock.');
        url = new URL(currentTab.url);
        if ( url.href.startsWith(strictBlockURL) ) {
            url = new URL(url.hash.slice(1));
        }
        tabURL.href = url.href || '';
    } catch {
    }
    if ( url === undefined ) { return false; }
    if ( url.hostname === '' ) { return false; }
    if ( /^https?:/.test(url.protocol) === false ) { return false; }

    const response = await sendMessage({
        what: 'popupPanelData',
        origin: url.origin,
        hostname: tabURL.hostname,
    });
    if ( response instanceof Object === false ) { return false; }
    Object.assign(popupPanelData, response);

    renderAdminRules();

    setFilteringMode(popupPanelData.level);

    {
        const hn = punycode.toUnicode(tabURL.hostname);
        const [ subPart, domPart ] = splitHostname(hn);
        const [ elemSub, elemDom ] = qs$('#hostname').children;
        if ( elemSub && elemDom ) {
            dom.text(elemSub, subPart);
            dom.text(elemDom, domPart);
        } else {
            dom.text('#hostname', hn);
        }
    }

    dom.cl.toggle('#gotoMatchedRules', 'enabled',
        popupPanelData.isSideloaded === true &&
        popupPanelData.developerMode &&
        typeof currentTab.id === 'number' &&
        isNaN(currentTab.id) === false
    );

    const isHTTP = url.protocol === 'http:' || url.protocol === 'https:';
    dom.cl.toggle(dom.root, 'isHTTP', isHTTP);

    dom.cl.toggle('#gotoUnpicker', 'enabled', popupPanelData.hasCustomFilters);

    return true;
}

async function tryInit() {
    try {
        const status = await init();
        if ( status === false ) {
            dom.cl.add(dom.body, 'nodata');
            dom.text('#hostname', i18n$('popupNoWebsite'));
        }
    } catch {
    } finally {
        dom.cl.remove(dom.body, 'loading', 'busy');
    }
}

tryInit();

/******************************************************************************/

