/*******************************************************************************

    uBlock Origin - a comprehensive, efficient content blocker
    Copyright (C) 2018-present Raymond Hill

    uZero UI Icon Pack — Lucide-style 24x24 thin-stroke geometric icons
    harmonized with VeloShot (stroke-width 1.85, round caps & joins).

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

/******************************************************************************/

export const faIconsInit = (( ) => {

    // Unified 24x24 Lucide-style thin-stroke vector icon map
    const svgIcons = new Map([
        [ 'angle-up',               'm18 15-6-6-6 6' ],
        [ 'arrow-right',            'M5 12h14 M12 5l7 7-7 7' ],
        [ 'bar-chart',              'M18 20V10 M12 20V4 M6 20v-6' ],
        [ 'bolt',                   'M13 2 3 14h9l-1 8 10-12h-9l1-8z' ],
        [ 'book',                   'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z' ],
        [ 'clipboard',              'M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2 M9 3h6v4H9z' ],
        [ 'clock-o',                'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 6v6l4 2' ],
        [ 'cloud-download',         'M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2 M12 13v8 M8 17l4 4 4-4' ],
        [ 'cloud-upload',           'M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2 M12 21v-8 M16 17l-4-4-4 4' ],
        [ 'check',                  'M20 6 9 17l-5-5' ],
        [ 'code',                   'm18 16 4-4-4-4 M6 8l-4 4 4 4 M14.5 4l-5 16' ],
        [ 'cog',                    'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' ],
        [ 'cogs',                   'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' ],
        [ 'comment-alt',            'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' ],
        [ 'double-angle-left',      'm11 17-5-5 5-5 M18 17l-5-5 5-5' ],
        [ 'double-angle-up',        'm17 11-5-5-5 5 M17 18l-5-5-5 5' ],
        [ 'download-alt',           'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3' ],
        [ 'eraser',                 'm7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21 M22 21H7 M5 11l9 9' ],
        [ 'exclamation-triangle',   'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3z M12 9v4 M12 17h.01' ],
        [ 'external-link',          'M15 3h6v6 M10 14 21 3 M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' ],
        [ 'eye-dropper',            'm2 22 1-1h3l9-9 M3 21v-3l9-9 M15 6l3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4z' ],
        [ 'eye-open',               'M2.06 12.35a1 1 0 0 1 0-.7C3.42 7.55 7.36 5 12 5s8.58 2.55 9.94 6.65a1 1 0 0 1 0 .7C20.58 16.45 16.64 19 12 19s-8.58-2.55-9.94-6.65z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z' ],
        [ 'eye-slash',              'M9.88 9.88a3 3 0 1 0 4.24 4.24 M10.73 5.08A10.43 10.43 0 0 1 12 5c4.64 0 8.58 2.55 9.94 6.65a1 1 0 0 1 0 .7 10.5 10.5 0 0 1-1.67 2.68 M6.61 6.61A10.5 10.5 0 0 0 2.06 11.65a1 1 0 0 0 0 .7C3.42 16.45 7.36 19 12 19a10.4 10.4 0 0 0 5.39-1.61 M2 2l20 20' ],
        [ 'files-o',                'M8 8h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V8z M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' ],
        [ 'film',                   'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M7 3v18 M17 3v18 M3 7.5h4 M3 12h18 M3 16.5h4 M17 7.5h4 M17 16.5h4' ],
        [ 'filter',                 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z' ],
        [ 'floppy-o',               'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M17 21v-8H7v8 M7 3v5h8' ],
        [ 'font',                   'M4 7V4h16v3 M9 20h6 M12 4v16' ],
        [ 'home',                   'm3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10' ],
        [ 'info-circle',            'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M12 16v-4 M12 8h.01' ],
        [ 'list-alt',               'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z M14 2v4a2 2 0 0 0 2 2h4 M10 9H8 M16 13H8 M16 17H8' ],
        [ 'lock',                   'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 10 0v4' ],
        [ 'magic',                  'm21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.2 1.2 0 0 0 1.72 0L21.64 5.36a1.2 1.2 0 0 0 0-1.72z M14 7l3 3 M5 6v4 M19 14v4 M10 2v2 M7 8H3 M21 16h-4 M11 3H9' ],
        [ 'pause-circle-o',         'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M10 15V9 M14 15V9' ],
        [ 'play-circle-o',          'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M10 8l6 4-6 4V8z' ],
        [ 'plus',                   'M5 12h14 M12 5v14' ],
        [ 'power-off',              'M12 2v10 M18.4 6.6a9 9 0 1 1-12.77.04' ],
        [ 'question-circle',        'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3 M12 17h.01' ],
        [ 'refresh',                'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8 M21 3v5h-5' ],
        [ 'reply',                  'M9 14 4 9l5-5 M20 20v-7a4 4 0 0 0-4-4H4' ],
        [ 'save',                   'M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M17 21v-8H7v8 M7 3v5h8' ],
        [ 'search',                 'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16z m10 18-4.3-4.3' ],
        [ 'sliders',                'M21 4h-7 M10 4H3 M21 12h-9 M8 12H3 M21 20h-5 M12 20H3 M14 2v4 M8 10v4 M16 18v4' ],
        [ 'spinner',                'M21 12a9 9 0 1 1-6.219-8.56' ],
        [ 'sun',                    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.93 4.93l1.41 1.41 M17.66 17.66l1.41 1.41 M2 12h2 M20 12h2 M6.34 17.66l-1.41 1.41 M19.07 4.93l-1.41 1.41' ],
        [ 'sun-o',                  'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v2 M12 20v2 M4.93 4.93l1.41 1.41 M17.66 17.66l1.41 1.41 M2 12h2 M20 12h2 M6.34 17.66l-1.41 1.41 M19.07 4.93l-1.41 1.41' ],
        [ 'terminal',               'm4 17 6-6-6-6 M12 19h8' ],
        [ 'times',                  'M18 6 6 18 M6 6l12 12' ],
        [ 'trash-o',                'M3 6h18 M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6 M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2 M10 11v6 M14 11v6' ],
        [ 'undo',                   'M9 14 4 9l5-5 M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11' ],
        [ 'unlink',                 'm18.84 12.25 1.72-1.71a5 5 0 0 0-7.07-7.07l-1.72 1.71 M5.17 11.75l-1.71 1.71a5 5 0 0 0 7.07 7.07l1.71-1.71 M8 2v3 M2 8h3 M16 19v3 M19 16h3' ],
        [ 'unlock-alt',             'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z M7 11V7a5 5 0 0 1 9.9-1' ],
        [ 'upload-alt',             'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12' ],
        [ 'volume-up',              'M11 5 6 9H2v6h4l5 4V5z M15.54 8.46a5 5 0 0 1 0 7.07 M19.07 4.93a10 10 0 0 1 0 14.14' ],
        [ 'zoom-in',                'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16z m10 18-4.3-4.3 M11 8v6 M8 11h6' ],
        [ 'zoom-out',               'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16z m10 18-4.3-4.3 M8 11h6' ],
        [ 'ph-popups',              'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M2 8h20 M6 6h.01 M10 6h.01' ],
        [ 'ph-readermode-text-size','M4 7V4h16v3 M9 20h6 M12 4v16' ],
    ]);

    return function(root) {
        const icons = (root || document).querySelectorAll('.fa-icon');
        if ( icons.length === 0 ) { return; }
        const svgNS = 'http://www.w3.org/2000/svg';
        for ( const icon of icons ) {
            if ( icon.firstChild === null || icon.firstChild.nodeType !== 3 ) {
                continue;
            }
            const name = icon.firstChild.nodeValue.trim();
            if ( name === '' ) { continue; }
            const svg = document.createElementNS(svgNS, 'svg');
            svg.classList.add('fa-icon_' + name);
            const pathData = svgIcons.get(name);
            if ( pathData === undefined ) {
                let file;
                if ( name.startsWith('ph-') ) {
                    file = 'photon';
                } else if ( name.startsWith('md-') ) {
                    file = 'material-design';
                } else {
                    continue;
                }
                const use = document.createElementNS(svgNS, 'use');
                use.setAttribute('href', `/img/${file}.svg#${name}`);
                svg.appendChild(use);
            } else {
                svg.setAttribute('viewBox', '0 0 24 24');
                svg.setAttribute('fill', 'none');
                svg.setAttribute('stroke', 'currentColor');
                svg.setAttribute('stroke-width', '1.85');
                svg.setAttribute('stroke-linecap', 'round');
                svg.setAttribute('stroke-linejoin', 'round');
                svg.setAttribute('aria-hidden', 'true');
                const path = document.createElementNS(svgNS, 'path');
                path.setAttribute('d', pathData);
                svg.appendChild(path);
            }
            icon.replaceChild(svg, icon.firstChild);
            if ( icon.classList.contains('fa-icon-badged') ) {
                const badge = document.createElement('span');
                badge.className = 'fa-icon-badge';
                icon.insertBefore(badge, icon.firstChild.nextSibling);
            }
        }
    };
})();

faIconsInit();
