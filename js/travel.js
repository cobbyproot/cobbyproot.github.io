/* COBBY — annual convention posters, connected by one winding timeline. */
(function () {
    'use strict';

    const panel = document.getElementById('tab-travel');
    const timeline = document.getElementById('travel-timeline');
    const entries = document.getElementById('travel-entries');
    const thread = document.getElementById('travel-thread');
    const yearsNav = document.getElementById('travel-years');
    const readout = document.getElementById('travel-readout');
    if (!panel || !timeline || !entries || !thread || !yearsNav || !readout) return;

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text != null) node.textContent = text;
        return node;
    }

    function bi(node, en, vi) {
        const english = el('span', null, en);
        const vietnamese = el('span', null, vi);
        english.lang = 'en';
        vietnamese.lang = 'vi';
        node.append(english, vietnamese);
        return node;
    }

    function icon(name) {
        const node = el('i', `fas fa-${name}`);
        node.setAttribute('aria-hidden', 'true');
        return node;
    }

    function eventPhoto(url) {
        return { src: url, thumbnail: url };
    }

    const SUPABASE_URL = 'https://jnstohrqcfwfbybnjfhh.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Impuc3RvaHJxY2Z3ZmJ5Ym5qZmhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkwMDQ3MzcsImV4cCI6MjEwNDU4MDczN30.GYtu89cvS4KcDh9xA3dkwP6RVg8s-ElHgYjmAA5O8eY';

    // Built-in fallback events when Supabase travel_events is not yet populated.
    const DEFAULT_EVENTS = [
        {
            id: 'fuve-2023', name: 'FUVE 2023',
            start: '2023-10-15', end: '2023-10-15',
            dateEn: '15 Oct 2023', dateVi: '15 thg 10, 2023',
            cityEn: 'Ho Chi Minh City, Vietnam', cityVi: 'TP. Hồ Chí Minh, Việt Nam',
            poster: './assets/posters/fuve-2023.jpg',
            posterCrop: { x: 79, y: 51, zoom: 1 },
            photos: [],
        },
        {
            id: 'fuve-2024', name: 'FUVE 2024',
            start: '2024-08-18', end: '2024-08-18',
            dateEn: '18 Aug 2024', dateVi: '18 thg 8, 2024',
            cityEn: 'Ho Chi Minh City, Vietnam', cityVi: 'TP. Hồ Chí Minh, Việt Nam',
            poster: './assets/posters/fuve-2024.jpg',
            posterCrop: { x: 50, y: 50, zoom: 1 },
            photos: [eventPhoto('https://i.postimg.cc/0MmcfP6w/132.jpg')],
        },
        {
            id: 'thaitails-2025', name: 'Thaitails 2025',
            start: '2025-03-22', end: '2025-03-23',
            dateEn: '22–23 Mar 2025', dateVi: '22–23 thg 3, 2025',
            cityEn: 'Nonthaburi, Thailand', cityVi: 'Nonthaburi, Thái Lan',
            poster: './assets/posters/thaitails-2025.jpg',
            posterCrop: { x: 50, y: 50, zoom: 1 },
            photos: [eventPhoto('https://i.postimg.cc/YGgb3M44/FB-IMG-1743880859480.jpg')],
        },
        {
            id: 'fuve-2025', name: 'FUVE 2025',
            start: '2025-08-02', end: '2025-08-02',
            dateEn: '2 Aug 2025', dateVi: '2 thg 8, 2025',
            cityEn: 'Ho Chi Minh City, Vietnam', cityVi: 'TP. Hồ Chí Minh, Việt Nam',
            poster: './assets/posters/fuve-2025.jpg',
            posterCrop: { x: 9, y: 51, zoom: 1 },
            photos: [eventPhoto('https://i.postimg.cc/V60pL867/FB-IMG-1754213814117.jpg')],
        },
        {
            id: 'furgiv-2025', name: 'FurGIV 2025',
            start: '2025-09-20', end: '2025-09-20',
            dateEn: '20 Sep 2025', dateVi: '20 thg 9, 2025',
            cityEn: 'Hanoi, Vietnam', cityVi: 'Hà Nội, Việt Nam',
            poster: './assets/posters/furgiv-2025.jpg',
            posterCrop: { x: 48, y: 50, zoom: 1 },
            photos: [eventPhoto('https://i.postimg.cc/jwNZXtWL/MAY3730.jpg')],
        },
        {
            id: 'siampaws-2026', name: 'SiamPaws 2026',
            start: '2026-06-06', end: '2026-06-07',
            dateEn: '6–7 Jun 2026', dateVi: '6–7 thg 6, 2026',
            cityEn: 'Bangkok, Thailand', cityVi: 'Bangkok, Thái Lan',
            poster: './assets/posters/siampaws-2026.webp',
            posterCrop: { x: 50, y: 50, zoom: 1 },
            photos: [eventPhoto('https://i.postimg.cc/dkd4Bw7k/photo-2026-06-21-12-47-49.jpg')],
        },
        {
            id: 'fuve-2026', name: 'FUVE 2026',
            start: '2026-08-15', end: '2026-08-15',
            dateEn: '15 Aug 2026', dateVi: '15 thg 8, 2026',
            cityEn: 'Ho Chi Minh City, Vietnam', cityVi: 'TP. Hồ Chí Minh, Việt Nam',
            poster: './assets/posters/fuve-2026.jpg',
            posterCrop: { x: 73, y: 51, zoom: 1 },
            photos: [],
        },
        {
            id: 'furgiv-2026', name: 'FurGIV 2026',
            start: '2026-09-19', end: '2026-09-19',
            dateEn: '19 Sep 2026', dateVi: '19 thg 9, 2026',
            cityEn: 'Hanoi, Vietnam', cityVi: 'Hà Nội, Việt Nam',
            poster: './assets/posters/furgiv-2026.jpg',
            posterCrop: { x: 48, y: 50, zoom: 1 },
            photos: [],
        },
        {
            id: 'furum-2026', name: 'FURUM 2026',
            start: '2026-12-11', end: '2026-12-13',
            dateEn: '11–13 Dec 2026', dateVi: '11–13 thg 12, 2026',
            cityEn: 'Petaling Jaya, Malaysia', cityVi: 'Petaling Jaya, Malaysia',
            poster: './assets/posters/furum-2026.jpg',
            posterCrop: { x: 50, y: 48, zoom: 1.04 },
            photos: [],
        },
    ];

    let EVENTS = DEFAULT_EVENTS.slice();
    let ordered = [];
    let years = [];
    const eventNodes = new Map();
    const yearNodes = new Map();
    const statusNodes = new Map();
    let openAlbumId = null;
    let drawFrame = 0;
    let statusTimer = 0;

    function normalizeEvent(row) {
        const photos = Array.isArray(row.photos)
            ? row.photos.map((p) => (typeof p === 'string' ? eventPhoto(p) : { src: p.src || p.url, thumbnail: p.thumbnail || p.thumbnail_url || p.src || p.url })).filter((p) => p.src)
            : [];
        return {
            id: row.id,
            name: row.name,
            start: row.start_date || row.start,
            end: row.end_date || row.end || row.start_date || row.start,
            dateEn: row.date_en || row.dateEn || row.start_date || row.start,
            dateVi: row.date_vi || row.dateVi || row.date_en || row.dateEn || row.start_date || row.start,
            cityEn: row.city_en || row.cityEn || '',
            cityVi: row.city_vi || row.cityVi || row.city_en || row.cityEn || '',
            poster: row.poster_url !== undefined ? row.poster_url : (row.poster || null),
            posterCrop: row.poster_crop || row.posterCrop || null,
            photos,
        };
    }

    function syncEventOrder() {
        ordered = EVENTS.slice().sort((a, b) => b.start.localeCompare(a.start));
        years = [...new Set(ordered.map((event) => event.start.slice(0, 4)))];
    }
    syncEventOrder();

    function statusOf(event, now = Date.now()) {
        if (now < new Date(`${event.start}T00:00:00`).getTime()) return 'planned';
        const afterEnd = new Date(`${event.end}T00:00:00`);
        afterEnd.setDate(afterEnd.getDate() + 1);
        if (now >= afterEnd.getTime()) return 'past';
        return 'now';
    }

    function reducedMotion() {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
            !!window.CobbyPerf?.trimsMotion();
    }

    function scrollToNode(node) {
        if (!node) return;
        node.focus({ preventScroll: true });
        node.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'instant' : 'smooth' });
    }

    function openPhoto(url) {
        if (typeof window.openModal === 'function') window.openModal(url);
        else window.open(url, '_blank', 'noopener,noreferrer');
    }

    function buildPoster(event) {
        const figure = el('figure', 'travel-poster');
        const surface = el(event.poster ? 'button' : 'div', 'travel-poster-surface');
        const pending = el('span', 'travel-poster-pending');
        pending.append(icon('image'));
        pending.append(bi(el('span'), 'theme poster', 'poster chủ đề'));
        pending.append(bi(el('small'), 'coming soon', 'sắp có'));
        surface.append(pending);

        if (event.poster) {
            surface.type = 'button';
            surface.append(bi(el('span', 'sr-only'),
                `Open ${event.name} theme poster`, `Xem poster chủ đề ${event.name}`));
            const isCropped = event.posterCrop?.fit === 'crop';
            if (isCropped) surface.classList.add('is-cropped');
            const img = el('img');
            img.alt = '';
            img.loading = 'eager';
            img.decoding = 'async';
            const onImgLoad = () => {
                pending.hidden = true;
                if (!isCropped && img.naturalWidth && img.naturalHeight) {
                    surface.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
                }
                scheduleDraw();
                window.ScrollTrigger?.refresh();
            };
            if (img.complete && img.naturalWidth) onImgLoad();
            else img.addEventListener('load', onImgLoad, { once: true });
            img.addEventListener('error', () => {
                img.remove();
                pending.replaceChildren(icon('image'), bi(el('span'),
                    'poster unavailable', 'chưa tải được poster'));
                surface.disabled = true;
                scheduleDraw();
            }, { once: true });
            if (isCropped && event.posterCrop) {
                const { x = 50, y = 50, zoom = 1 } = event.posterCrop;
                img.style.setProperty('--crop-x', `${x}%`);
                img.style.setProperty('--crop-y', `${y}%`);
                img.style.setProperty('--crop-zoom', String(zoom));
            }
            img.src = event.poster;
            surface.append(img);
            surface.addEventListener('click', () => openPhoto(event.poster));
        }

        figure.append(surface);
        return figure;
    }

    function photoButton(event, photo, index, full) {
        const button = el('button', full ? 'travel-album-photo' : 'travel-thumb');
        button.type = 'button';
        button.append(bi(el('span', 'sr-only'),
            `Open ${event.name} photo ${index + 1}`, `Xem ảnh ${index + 1} tại ${event.name}`));
        const image = el('img');
        image.alt = '';
        image.loading = full ? 'lazy' : 'eager';
        image.decoding = 'async';
        if (full) {
            const onAlbumLoad = () => {
                if (image.naturalWidth && image.naturalHeight) {
                    button.style.aspectRatio = `${image.naturalWidth} / ${image.naturalHeight}`;
                    scheduleDraw();
                }
            };
            if (image.complete && image.naturalWidth) onAlbumLoad();
            else image.addEventListener('load', onAlbumLoad, { once: true });
        }
        image.addEventListener('error', () => {
            image.remove();
            button.disabled = true;
            button.replaceChildren(icon('image'), bi(el('span', full ? null : 'sr-only'),
                'photo unavailable', 'chưa tải được ảnh'));
        }, { once: true });
        image.src = full ? photo.src : photo.thumbnail || photo.src;
        button.append(image);
        button.addEventListener('click', () => openPhoto(photo.src));
        return button;
    }

    function closeAlbum(id, restoreFocus) {
        const record = eventNodes.get(id);
        if (!record) return;
        record.album.hidden = true;
        record.toggle.setAttribute('aria-expanded', 'false');
        record.toggleIcon.className = 'fas fa-plus';
        if (openAlbumId === id) openAlbumId = null;
        if (restoreFocus) record.toggle.focus({ preventScroll: true });
        scheduleDraw();
        window.ScrollTrigger?.refresh();
    }

    function toggleAlbum(event) {
        const record = eventNodes.get(event.id);
        if (openAlbumId === event.id) {
            closeAlbum(event.id, false);
            return;
        }
        if (openAlbumId) closeAlbum(openAlbumId, false);
        if (!record.album.childElementCount) {
            const head = el('div', 'travel-album-head');
            const title = bi(el('h5'), `${event.name} · photos`, `${event.name} · ảnh`);
            title.id = `${event.id}-album-title`;
            const close = el('button', 'travel-album-close');
            close.type = 'button';
            close.append(icon('xmark'), bi(el('span', 'sr-only'), 'Close album', 'Đóng album'));
            close.addEventListener('click', () => closeAlbum(event.id, true));
            head.append(title, close);
            record.album.append(head);
            if (event.photos.length) {
                const photos = el('div', 'travel-album-photos');
                event.photos.forEach((photo, i) => photos.append(photoButton(event, photo, i, true)));
                record.album.append(photos);
            } else {
                record.album.append(bi(el('p', 'travel-album-empty'),
                    'no photos here yet.', 'chưa có ảnh ở đây.'));
            }
            record.album.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !document.getElementById('artModal')?.classList.contains('active')) {
                    closeAlbum(event.id, true);
                }
            });
        }
        openAlbumId = event.id;
        record.album.hidden = false;
        record.toggle.setAttribute('aria-expanded', 'true');
        record.toggleIcon.className = 'fas fa-minus';
        scheduleDraw();
        window.ScrollTrigger?.refresh();
    }

    function buildEvent(event, position) {
        const stop = el('li', `travel-stop${position % 2 ? ' is-right' : ''}`);
        stop.id = `travel-${event.id}`;
        const article = el('article', 'travel-event');
        const details = el('div', 'travel-details');
        const title = el('h4', 'travel-name', event.name);
        title.id = `${event.id}-title`;
        title.tabIndex = -1;
        article.setAttribute('aria-labelledby', title.id);
        const date = bi(el('time', 'travel-date'), event.dateEn, event.dateVi);
        date.dateTime = event.start;
        const status = el('p', 'travel-status');
        details.append(title, date, bi(el('p', 'travel-place'), event.cityEn, event.cityVi), status);
        statusNodes.set(event.id, status);

        const strip = el('div', 'travel-photo-strip');
        event.photos.slice(0, 3).forEach((photo, i) => strip.append(photoButton(event, photo, i, false)));
        if (!event.photos.length) {
            strip.append(bi(el('span', 'travel-photo-empty'), 'photos soon', 'ảnh sắp có'));
        }
        const toggle = el('button', 'travel-album-toggle');
        toggle.type = 'button';
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-controls', `${event.id}-album`);
        const toggleIcon = icon('plus');
        toggle.append(toggleIcon, bi(el('span', 'sr-only'),
            `${event.name} photo gallery`, `Thư viện ảnh ${event.name}`));
        toggle.addEventListener('click', () => toggleAlbum(event));
        toggle.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && openAlbumId === event.id) {
                closeAlbum(event.id, true);
            }
        });
        strip.append(toggle);
        details.append(strip);
        const poster = buildPoster(event);
        article.dataset.event = event.id;
        article.append(poster, details);

        const album = el('section', 'travel-album');
        album.id = `${event.id}-album`;
        album.setAttribute('aria-labelledby', `${event.id}-album-title`);
        album.hidden = true;
        stop.append(article, album);
        eventNodes.set(event.id, {
            stop, title, article, poster, album, toggle, toggleIcon,
            surface: poster.querySelector('.travel-poster-surface'),
            tiltFrame: 0, revealed: false,
        });
        return stop;
    }

    function render() {
        syncEventOrder();
        entries.replaceChildren();
        yearsNav.replaceChildren();
        eventNodes.clear();
        yearNodes.clear();
        statusNodes.clear();
        openAlbumId = null;
        currentId = null;
        let position = 0;
        years.forEach((year) => {
            const section = el('section', 'travel-year');
            section.id = `travel-year-${year}`;
            const heading = el('h3', 'travel-year-title', year);
            heading.id = `travel-year-title-${year}`;
            heading.tabIndex = -1;
            section.setAttribute('aria-labelledby', heading.id);
            const list = el('ol', 'travel-year-list');
            ordered.filter((event) => event.start.startsWith(year))
                .forEach((event) => list.append(buildEvent(event, position++)));
            section.append(heading, list);
            entries.append(section);
            yearNodes.set(year, heading);

            const link = el('a', null, year);
            link.href = `#${section.id}`;
            link.addEventListener('click', (e) => {
                e.preventDefault();
                scrollToNode(heading);
            });
            yearsNav.append(link);
        });
        refreshStatus();
    }

    function refreshStatus() {
        clearTimeout(statusTimer);
        const now = Date.now();
        const next = ordered.slice().reverse().find((event) => statusOf(event, now) !== 'past');
        readout.replaceChildren();
        if (next) bi(readout, `next stop · ${next.name}`, `điểm đến tiếp theo · ${next.name}`);
        else bi(readout, `${EVENTS.length} conventions · ${years.at(-1)}–${years[0]}`,
            `${EVENTS.length} sự kiện · ${years.at(-1)}–${years[0]}`);
        EVENTS.forEach((event) => {
            const status = statusOf(event, now);
            const node = statusNodes.get(event.id);
            node.replaceChildren();
            node.hidden = status === 'past';
            eventNodes.get(event.id).stop.classList.toggle('is-upcoming', status !== 'past');
            eventNodes.get(event.id).stop.classList.toggle('is-next', event === next);
            if (status === 'now') bi(node, 'happening now', 'đang diễn ra');
            else if (status === 'planned') bi(node, event === next ? 'next up' : 'upcoming', 'sắp tới');
        });
        if (!document.hidden && panel.classList.contains('active')) {
            const midnight = new Date(now);
            midnight.setHours(24, 0, 0, 0);
            statusTimer = setTimeout(() => {
                refreshStatus();
                scheduleDraw();
            }, midnight.getTime() - now + 50);
        }
    }

    const SVG_NS = 'http://www.w3.org/2000/svg';
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const routeLegs = [];
    const entrances = new Set();
    let routeStops = [];
    let progressClip = null;
    let scrollFrame = 0;
    let hoverId = null;
    let focusId = null;
    let currentId = null;
    let entranceObserver = null;

    function svg(tag, attributes) {
        const node = document.createElementNS(SVG_NS, tag);
        Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
        return node;
    }

    // Layout coordinates ignore hover/reveal transforms, keeping the route fixed
    // to its anchors while the artwork moves above them.
    function layoutBox(node) {
        let x = 0;
        let y = 0;
        for (let parent = node; parent && parent !== timeline; parent = parent.offsetParent) {
            x += parent.offsetLeft;
            y += parent.offsetTop;
        }
        return { x, y, width: node.offsetWidth, height: node.offsetHeight };
    }

    function highlightRoute() {
        const selected = hoverId || focusId;
        routeLegs.forEach((leg) => {
            leg.node.classList.toggle('is-active', leg.from === selected || leg.to === selected);
        });
    }

    function updateScroll() {
        scrollFrame = 0;
        if (document.hidden || !panel.classList.contains('active') || !routeStops.length) return;
        const top = timeline.getBoundingClientRect().top;
        const readingLine = window.innerHeight * 0.68 - top;
        if (progressClip) {
            const height = panel.dataset.motion === 'still' ? 0 :
                Math.max(0, Math.min(timeline.offsetHeight, readingLine));
            progressClip.setAttribute('height', height);
        }
        const closest = routeStops.reduce((best, stop) =>
            Math.abs(stop.centerY - readingLine) < Math.abs(best.centerY - readingLine) ? stop : best);
        if (currentId === closest.id) return;
        currentId = closest.id;
        eventNodes.forEach((record, id) => record.stop.classList.toggle('is-current', id === currentId));
        yearsNav.querySelectorAll('a').forEach((link) => {
            if (link.textContent === closest.year) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
        });
    }

    function scheduleScroll() {
        if (!scrollFrame && !document.hidden && panel.classList.contains('active')) {
            scrollFrame = requestAnimationFrame(updateScroll);
        }
    }

    function drawThread() {
        drawFrame = 0;
        if (!panel.classList.contains('active') || !timeline.clientWidth) return;
        const width = timeline.clientWidth;
        const height = timeline.offsetHeight;
        thread.setAttribute('viewBox', `0 0 ${width} ${height}`);
        thread.replaceChildren();
        routeLegs.length = 0;
        routeStops = ordered.map((event) => {
            const record = eventNodes.get(event.id);
            const surface = layoutBox(record.surface);
            return {
                id: event.id, year: event.start.slice(0, 4), surface,
                centerY: surface.y + surface.height / 2,
            };
        });

        const defs = svg('defs', {});
        const clip = svg('clipPath', { id: 'travel-progress-clip', clipPathUnits: 'userSpaceOnUse' });
        progressClip = svg('rect', { x: 0, y: 0, width, height: 0 });
        clip.append(progressClip);
        // Years and expanded albums are breaks in the route, never waypoints.
        const mask = svg('mask', {
            id: 'travel-route-clearance', maskUnits: 'userSpaceOnUse',
            x: 0, y: 0, width, height, 'mask-type': 'luminance',
        });
        mask.append(svg('rect', { x: 0, y: 0, width, height, fill: 'white' }));
        entries.querySelectorAll('.travel-year-title, .travel-album:not([hidden])').forEach((node) => {
            const box = layoutBox(node);
            mask.append(svg('rect', {
                x: box.x - 12, y: box.y - 12, width: box.width + 24,
                height: box.height + 24, fill: 'black',
            }));
        });
        defs.append(clip, mask);
        thread.append(defs);

        routeStops.slice(1).forEach((next, index) => {
            const previous = routeStops[index];
            const a = previous.surface;
            const b = next.surface;
            // The pictures face each other across the middle of the column, so
            // the thread leaves the middle of one foot and enters the middle of
            // the next head, vertically at both ends — no rail, no handle, just
            // a hung line between the artworks.
            const startX = a.x + a.width / 2;
            const startY = a.y + a.height;
            const endX = b.x + b.width / 2;
            const endY = b.y;
            const drop = Math.max(24, (endY - startY) * 0.5);
            const d = `M ${startX} ${startY} ` +
                `C ${startX} ${startY + drop}, ${endX} ${endY - drop}, ${endX} ${endY}`;
            const group = svg('g', { class: 'travel-leg', mask: 'url(#travel-route-clearance)' });
            group.dataset.from = previous.id;
            group.dataset.to = next.id;
            group.append(svg('path', { d, class: 'travel-route-base' }));
            const progress = svg('g', { class: 'travel-route-progress-wrap', 'clip-path': 'url(#travel-progress-clip)' });
            progress.append(svg('path', { d, class: 'travel-route-progress' }));
            group.append(progress);
            thread.append(group);
            routeLegs.push({ node: group, from: previous.id, to: next.id });
        });
        highlightRoute();
        updateScroll();
    }

    function scheduleDraw() {
        if (!panel.classList.contains('active')) return;
        // The route is content, so a background preview must still lay it out.
        if (document.hidden) {
            cancelAnimationFrame(drawFrame);
            drawThread();
        } else if (!drawFrame) {
            drawFrame = requestAnimationFrame(drawThread);
        }
    }

    function resetTilt(record) {
        cancelAnimationFrame(record.tiltFrame);
        record.tiltFrame = 0;
        record.surface.style.removeProperty('--tilt-x');
        record.surface.style.removeProperty('--tilt-y');
    }

    function setupInteractions() {
        eventNodes.forEach((record, id) => {
            record.article.addEventListener('pointerenter', () => { hoverId = id; highlightRoute(); });
            record.article.addEventListener('pointerleave', () => { hoverId = null; highlightRoute(); resetTilt(record); });
            record.article.addEventListener('focusin', () => { focusId = id; highlightRoute(); });
            record.article.addEventListener('focusout', (event) => {
                if (!record.article.contains(event.relatedTarget)) { focusId = null; highlightRoute(); }
            });
            record.surface.addEventListener('pointermove', (event) => {
                if (panel.dataset.motion !== 'full' || !hoverQuery.matches || event.pointerType !== 'mouse') return;
                record.pointer = { x: event.clientX, y: event.clientY };
                if (record.tiltFrame) return;
                record.tiltFrame = requestAnimationFrame(() => {
                    record.tiltFrame = 0;
                    const box = record.poster.getBoundingClientRect();
                    const x = Math.max(-1, Math.min(1, (record.pointer.x - box.left) / box.width * 2 - 1));
                    const y = Math.max(-1, Math.min(1, (record.pointer.y - box.top) / box.height * 2 - 1));
                    record.surface.style.setProperty('--tilt-x', `${-y * 4}deg`);
                    record.surface.style.setProperty('--tilt-y', `${x * 5}deg`);
                });
            });
            record.surface.addEventListener('pointerleave', () => resetTilt(record));
            record.surface.addEventListener('pointercancel', () => resetTilt(record));
        });
    }

    let motionGeneration = 0;

    function syncMotion() {
        const generation = ++motionGeneration;
        const tier = window.CobbyPerf?.tier;
        panel.dataset.motion = motionQuery.matches || tier === 'lite' ? 'still' :
            window.CobbyPerf?.trimsMotion() ? 'light' : 'full';
        entranceObserver?.disconnect();
        entrances.forEach((animation) => animation.cancel());
        entrances.clear();
        eventNodes.forEach(resetTilt);
        if (document.hidden || !panel.classList.contains('active') || panel.dataset.motion === 'still') return;
        if (window.IntersectionObserver) {
            entranceObserver = new IntersectionObserver((observations) => {
                if (generation !== motionGeneration || !panel.classList.contains('active') ||
                    panel.dataset.motion === 'still' || document.hidden) return;
                observations.forEach((observation) => {
                    if (!observation.isIntersecting) return;
                    entranceObserver.unobserve(observation.target);
                    const record = eventNodes.get(observation.target.dataset.event);
                    if (record.revealed) return;
                    record.revealed = true;
                    if (typeof record.article.animate !== 'function') return;
                    // Fade the stop into the route without moving its anchors.
                    const animation = record.article.animate([
                        { opacity: 0.72 },
                        { opacity: 1 },
                    ], { duration: 480, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
                    entrances.add(animation);
                    animation.onfinish = () => entrances.delete(animation);
                });
            }, { threshold: 0.16 });
            eventNodes.forEach((record) => {
                if (!record.revealed) entranceObserver.observe(record.article);
            });
        }
    }

    async function loadRemoteEvents() {
        if (!window.supabase) return;
        try {
            const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            const { data, error } = await client
                .from('travel_events')
                .select('*')
                .order('start_date', { ascending: false });
            if (error || !data || !data.length) return;
            EVENTS = data.map(normalizeEvent);
            render();
            setupInteractions();
            syncMotion();
            scheduleDraw();
            window.ScrollTrigger?.refresh();
        } catch (err) {
            /* Keep built-in fallback events if remote table is unavailable. */
        }
    }

    render();
    setupInteractions();
    syncMotion();
    loadRemoteEvents();
    new MutationObserver(() => {
        clearTimeout(statusTimer);
        syncMotion();
        if (!panel.classList.contains('active')) {
            cancelAnimationFrame(drawFrame);
            cancelAnimationFrame(scrollFrame);
            drawFrame = scrollFrame = 0;
            hoverId = focusId = null;
            return;
        }
        refreshStatus();
        scheduleDraw();
    }).observe(panel, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(scheduleDraw).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (window.ResizeObserver) new ResizeObserver(scheduleDraw).observe(entries);
    window.addEventListener('resize', scheduleDraw);
    window.addEventListener('scroll', scheduleScroll, { passive: true });
    document.fonts?.ready.then(scheduleDraw);
    document.addEventListener('visibilitychange', () => {
        clearTimeout(statusTimer);
        syncMotion();
        if (!document.hidden && panel.classList.contains('active')) { refreshStatus(); scheduleDraw(); }
    });
    motionQuery.addEventListener('change', () => { syncMotion(); scheduleScroll(); });
    window.CobbyPerf?.onChange(() => { syncMotion(); scheduleDraw(); });
    scheduleDraw();

    window.CobbyTravel = {
        get events() {
            return EVENTS.map((event) => ({
                id: event.id, name: event.name, status: statusOf(event),
                poster: event.poster, photos: event.photos.length,
            }));
        },
        get defaultEvents() {
            return DEFAULT_EVENTS.map((e) => ({ ...e, photos: e.photos.slice() }));
        },
        get openAlbum() { return openAlbumId; },
        reload: loadRemoteEvents,
    };
})();
