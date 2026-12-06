

if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

window.onbeforeunload = function () {
    window.scrollTo(0, 0);
};

// ---------------------------------------------------------------------------
// Boot gate
//
// `body.booting` holds the hero's moving parts invisible until the entrance
// timeline is about to play them in. Registered out here, before anything that
// can throw, so a stalled loader or a CDN that never answers still ends with a
// readable page: the gate is a courtesy, not a lock.
// ---------------------------------------------------------------------------
const HERO_PARTS = '.emitter, .hero-character-stage, .name-char, .ios-widget, .social-dock, .social-link, .scroll-hint';
let bootGateLifted = false;
let heroSettled = false;

function liftBootGate() {
    if (bootGateLifted) return;
    bootGateLifted = true;
    document.body.classList.remove('booting');
    document.dispatchEvent(new Event('boot:lifted'));
}

function settleHero() {
    if (heroSettled) return;
    heroSettled = true;
    window.__cobbyHeroSettled = true;
    document.dispatchEvent(new Event('hero:settled'));
}

// Last resort only: this fires when the boot script never got going, not when
// the visitor is simply reading. The boot screen raises `__cobbyBootLive` once
// its controls are wired, and from then on its exit belongs to the arrow.
setTimeout(() => {
    if (bootGateLifted) return;
    if (window.__cobbyBootLive) return;
    const loader = document.getElementById('global-loader');
    liftBootGate();
    settleHero();
    loader?.classList.add('hidden', 'retired');
    // Nothing played them in, so write the end state by hand. GSAP's inline
    // opacity would otherwise outlive the class and keep the hero dark.
    if (window.gsap) gsap.set(HERO_PARTS, { autoAlpha: 1, clearProps: 'transform,filter' });
}, 15000);

document.addEventListener("DOMContentLoaded", () => {
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
    setTimeout(() => window.scrollTo(0, 0), 50);

    const hasGsap = typeof window.gsap !== 'undefined';

    if (hasGsap) {
        gsap.registerPlugin(ScrollTrigger);
        gsap.set(HERO_PARTS, { autoAlpha: 0 });
    }

    // Detect touch/mobile — disable mouse-only features
    const isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 768;
    // Reduced motion means native, instant scrolling. Lenis is the thing that
    // hijacks the wheel, so under reduced motion it never starts.
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Smooth scroll is a nicety; both libraries come from a CDN, and the card
    // gets opened on convention wifi. If either is missing the page still works,
    // it just scrolls like a normal page.
    // lerp rather than duration: a fixed glide per wheel notch always reads as
    // lag behind the hand, while lerp chases the target every frame.
    const lenis = (window.Lenis && !reduceMotion) ? new Lenis({
        lerp: 0.14,
        smoothWheel: true,
    }) : null;

    const scrollToY = (y, opts) => {
        if (lenis) lenis.scrollTo(y, opts);
        else window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    };

    // The bottom dock only earns its screen space once the hero is behind us.
    const dock = document.getElementById('tab-dock');
    const raiseDock = () => {
        if (dock) dock.classList.toggle('raised', window.scrollY > window.innerHeight * 0.55);
    };

    if (lenis) {
        lenis.scrollTo(0, { immediate: true });
        lenis.on('scroll', raiseDock);
        if (hasGsap) {
            lenis.on('scroll', ScrollTrigger.update);
            gsap.ticker.add((time) => lenis.raf(time * 1000));
            gsap.ticker.lagSmoothing(0);
        } else {
            // No GSAP means no ticker to pump Lenis. Without its own loop the
            // wheel is still captured and the page simply stops scrolling.
            const pump = (time) => { lenis.raf(time); requestAnimationFrame(pump); };
            requestAnimationFrame(pump);
        }
    } else {
        window.addEventListener('scroll', raiseDock, { passive: true });
    }
    raiseDock();

    // No scrolling under the loader: the page is still changing height under
    // it, and every trigger measured now would be wrong by the time it lifts.
    // Once it lifts, everything is re-measured against the finished layout.
    if (lenis && document.getElementById('global-loader')) lenis.stop();
    document.addEventListener('boot:lifted', () => {
        if (lenis) {
            lenis.start();
            lenis.resize();
        }
    }, { once: true });

    // Defer ScrollTrigger's full-page layout measurement until the hero entrance
    // finishes so it never spikes frame 0 of the entrance timeline.
    document.addEventListener('hero:settled', () => {
        if (window.ScrollTrigger) {
            requestAnimationFrame(() => ScrollTrigger.refresh());
        }
    }, { once: true });

    window.switchTab = (tabId) => {
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.toggle('active', tab.id === `tab-${tabId}`);
        });

        // Roving tabindex: only the selected tab sits in the tab order, and
        // the arrow keys walk the rail from wherever it currently is.
        document.querySelectorAll('.dock-btn').forEach(btn => {
            const on = btn.id === `tab-btn-${tabId}`;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
            btn.tabIndex = on ? 0 : -1;
        });

        if (tabId === 'gallery' && typeof window.__fitGallery === 'function') {
            window.__fitGallery();
        }
        if (window.ScrollTrigger) window.ScrollTrigger.refresh();

        const targetEl = document.getElementById('tabs-container');
        if (targetEl) {
            const yPos = targetEl.getBoundingClientRect().top + window.pageYOffset - 120;
            scrollToY(yPos, { duration: 1.0 });
        }
    };

    const dockRail = document.querySelector('.dock-rail');
    if (dockRail) {
        dockRail.addEventListener('keydown', (e) => {
            const btns = [...dockRail.querySelectorAll('.dock-btn')];
            const i = btns.indexOf(document.activeElement);
            if (i < 0) return;
            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            const next = step ? btns[(i + step + btns.length) % btns.length]
                : e.key === 'Home' ? btns[0]
                : e.key === 'End' ? btns[btns.length - 1]
                : null;
            if (!next) return;
            e.preventDefault();
            next.focus();
            next.click();
        });
    }

    // -----------------------------------------------------------------------
    // Cloudinary image config
    //
    // Replace these placeholder URLs with real Cloudinary URLs once uploaded.
    // The background slideshow pulls from Supabase (tag: "background"), so it
    // doesn't need entries here.
    // -----------------------------------------------------------------------
    const CLOUDINARY_BASE = 'https://res.cloudinary.com/ffppnh9h/image/upload';

    const IMAGES = {
        hero:        'https://res.cloudinary.com/ffppnh9h/image/upload/f_auto,q_auto/v1789146261/Kho%CC%82ng_Co%CC%81_Tie%CC%82u_%C4%90e%CC%82%CC%80844_20260606005456.png',
        heroFull:    'https://res.cloudinary.com/ffppnh9h/image/upload/f_auto,q_auto/v1789146261/Kho%CC%82ng_Co%CC%81_Tie%CC%82u_%C4%90e%CC%82%CC%80844_20260606005456.png',
        cobbyRef:    'https://res.cloudinary.com/ffppnh9h/image/upload/f_auto,q_auto/v1789146635/Cobby_ref_1.png',
        cobbieRef1:  'https://res.cloudinary.com/ffppnh9h/image/upload/f_auto,q_auto/v1789146651/Cobbie_Refsheet_Template_1_-_Copy.png',
        cobbieRef2:  'https://res.cloudinary.com/ffppnh9h/image/upload/f_auto,q_auto/v1789146366/1787420928827.jpg',
        // Local Blender export (assets/models/cobby.glb). If this moves to
        // Cloudinary later, swap in the hosted URL here.
        cobbyModel3d: './assets/models/cobby.glb',
        // Drop a Cobbie export at this path and the right-hand model appears.
        cobbieModel3d: './assets/models/cobbie.glb',
        // View B on the Cobbie ref sheet swaps to this one.
        cobbieKemoModel3d: './assets/models/cobbie-kemo.glb',
        ogImage:     'https://res.cloudinary.com/ffppnh9h/image/upload/f_auto,q_auto/v1789060845/gallery/jzbjonwksafpwnzmfews.webp',
        favicon:     'https://iili.io/BrOrpGj.png',
        events: [
            'https://i.postimg.cc/dkd4Bw7k/photo-2026-06-21-12-47-49.jpg',
            'https://i.postimg.cc/jwNZXtWL/MAY3730.jpg',
            'https://i.postimg.cc/V60pL867/FB-IMG-1754213814117.jpg',
            'https://i.postimg.cc/YGgb3M44/FB-IMG-1743880859480.jpg',
            'https://i.postimg.cc/0MmcfP6w/132.jpg',
        ]
    };

    const SUPABASE_URL = 'https://jnstohrqcfwfbybnjfhh.supabase.co';
    const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Impuc3RvaHJxY2Z3ZmJ5Ym5qZmhoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkwMDQ3MzcsImV4cCI6MjEwNDU4MDczN30.GYtu89cvS4KcDh9xA3dkwP6RVg8s-ElHgYjmAA5O8eY';

    const modal = document.getElementById('artModal');
    const modalImg = document.getElementById('modalImg');

    window.openModal = (src) => {
        modal.classList.add('active');
        modal.classList.add('loading');
        modalImg.classList.remove('ready');

        const tempImg = new Image();
        tempImg.onload = () => {
            modalImg.src = src;
            modalImg.classList.add('ready');
            modal.classList.remove('loading');
        };
        tempImg.src = src;
    };

    window.closeModal = () => {
        modal.classList.remove('active');
        setTimeout(() => {
            modalImg.src = '';
            modalImg.classList.remove('ready');
            modal.classList.remove('loading');
        }, 300);
    };

    window.toggleLang = () => {
        document.querySelector('.lang-btn').classList.toggle('flipped');
        document.body.classList.toggle('lang-vi');
        const vi = document.body.classList.contains('lang-vi');
        document.body.classList.toggle('lang-en', !vi);

        // Keep the document, the chip's readout and its accessible name in step
        // with the body class the whole bilingual mechanism hangs off.
        document.documentElement.lang = vi ? 'vi' : 'en';
        const code = document.getElementById('lang-code');
        if (code) code.textContent = vi ? 'vi' : 'en';
        const chip = document.getElementById('lang-toggle');
        if (chip) chip.setAttribute('aria-label', vi ? 'Switch language to English' : 'Switch language to Vietnamese');

        if (lenis) lenis.resize();
    };

    // Escape closes the lightbox; it is the one dialog on the card.
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) window.closeModal();
    });

    // Anything styled as a button that is not one still has to behave like one
    // for the keyboard: the character stage and both reference sheets.
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const el = e.target;
        if (!(el instanceof Element) || el.getAttribute('role') !== 'button') return;
        if (el.tagName === 'BUTTON' || el.tagName === 'A') return;
        e.preventDefault();
        el.click();
    });

    // The private-link greeting. `?event=fuve2026` swaps the static card for the
    // FUVE offer and the gold-led edition; otherwise the overlay stays hidden and
    // its button is simply wired.
    const handleSpecialGreet = () => {
        const overlay = document.getElementById('special-greet-overlay');
        if (!overlay) return;

        const dismiss = () => {
            if (typeof gsap === 'undefined') {
                overlay.classList.add('hidden');
                return;
            }
            gsap.to(overlay, {
                opacity: 0,
                duration: 0.8,
                onComplete: () => overlay.classList.add('hidden'),
            });
        };

        const eventParam = new URLSearchParams(window.location.search).get('event');

        if (eventParam === 'fuve2026') {
            overlay.querySelector('.special-content').innerHTML = `
                <i class="fas fa-wand-magic-sparkles greet-icon"></i>
                <h3>hi there!</h3>
                <p>thank you for meeting me at <b>FUVE 2026</b>!</p>
                <p>want to read the card in the <b>FUVE 2026 edition</b> theme?</p>
                <div class="greet-actions">
                    <button type="button" id="activate-fuve" class="enter-btn">yes please</button>
                    <button type="button" id="close-greet" class="enter-btn is-ghost">standard</button>
                </div>
            `;
            overlay.classList.remove('hidden');
            document.getElementById('card-anim-wrapper').classList.add('play-enter');
            document.getElementById('activate-fuve').addEventListener('click', () => {
                document.body.classList.add('fuve-edition');
                dismiss();
            });
        }

        const closeBtn = document.getElementById('close-greet');
        if (closeBtn) closeBtn.addEventListener('click', dismiss);
    };

    window.copyGameUsername = (text, btn) => {
        const icon = btn.querySelector('i');
        navigator.clipboard.writeText(text).then(() => {
            btn.classList.add('copied');
            icon.className = 'fas fa-check';
            setTimeout(() => {
                btn.classList.remove('copied');
                icon.className = 'far fa-copy';
            }, 2000);
        }).catch(() => {
            // Clipboard is denied on plain http and behind some permissions, and
            // a silent no-op leaves a stranger thinking the card is broken.
            window.showToast(`could not copy — it is “${text}”`);
        });
    };

    // -----------------------------------------------------------------------
    // Background strip wall
    //
    // The backdrop is the owner's background-tagged artwork cut into rows that
    // drift against each other, under the whole wall turned 30° across the
    // viewport. The rotation is why the wall is sized from the *rotated*
    // viewport cover instead of the viewport: at 30° the viewport's corners
    // land outside a 100vw × 100vh box, and one fixed vmax size would run short
    // on one aspect ratio and waste pixels on another.
    // -----------------------------------------------------------------------
    const BG_ANGLE = 30;
    // px per second, one per row. Deliberately uneven, and the list is cycled.
    const BG_ROW_SPEEDS = [26, 40, 20, 34, 24, 46, 18, 38, 30, 22];

    const makeBgTile = (url) => {
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.loading = 'eager';
        img.decoding = 'async';
        img.draggable = false;
        return img;
    };

    const bgLoadState = {
        promise: null,
        done: 0,
        total: 0,
        listeners: new Set(),
        onProgress(fn) {
            this.listeners.add(fn);
            if (this.total > 0) fn(this.done, this.total);
            return () => this.listeners.delete(fn);
        },
        emit() {
            this.listeners.forEach((fn) => {
                try { fn(this.done, this.total); } catch (err) { /* isolated */ }
            });
        },
    };
    window.__cobbyBgLoad = bgLoadState;

    const initBgSlideshow = async () => {
        const bgContainer = document.getElementById('bg-slideshow');
        if (!bgContainer) return;

        let bgUrls = [];
        try {
            if (window.supabase) {
                const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
                const { data, error } = await client
                    .from('artworks')
                    .select('image_url, thumbnail_url')
                    .contains('tags', ['background'])
                    .order('created_at', { ascending: false });

                if (!error && data && data.length > 0) {
                    bgUrls = data
                        .map(row => row.thumbnail_url || row.image_url)
                        .filter(Boolean);
                }

                // A wall needs a wall's worth of pictures. When few artworks
                // carry the `background` tag, the rest of the gallery fills it
                // out — safe art only, through the same `is_nsfw` flag the
                // gallery's own default view uses.
                if (bgUrls.length < 10) {
                    const { data: recent, error: recentError } = await client
                        .from('artworks')
                        .select('image_url, thumbnail_url')
                        .eq('is_nsfw', false)
                        .order('created_at', { ascending: false })
                        .limit(60);

                    if (!recentError && recent) {
                        const seen = new Set(bgUrls);
                        recent.forEach((row) => {
                            const url = row.thumbnail_url || row.image_url;
                            if (url && !seen.has(url)) {
                                seen.add(url);
                                bgUrls.push(url);
                            }
                        });
                    }
                }
            }
        } catch (err) {
            console.warn('[BgSlideshow] Supabase query failed:', err.message);
        }

        if (bgUrls.length === 0) return;

        const perf = window.CobbyPerf;
        const level = perf && typeof perf.level === 'number' ? perf.level : 3;
        // Fewer, larger rows on weaker gear. Lite never animates the wall, and
        // bigger thumbnails mean fewer of them, so there is far less to paint.
        const rowCount = level <= 0 ? 5 : level <= 1 ? 8 : 10;

        let lastVw = 0;
        let lastVh = 0;
        let resizeTimer = 0;

        const build = () => {
            bgContainer.innerHTML = '';

            const vw = window.innerWidth || 1;
            const vh = window.innerHeight || 1;
            const rad = (BG_ANGLE * Math.PI) / 180;
            // The area the wall has to cover once turned, plus 12% overscan so
            // the end of a strip never becomes the edge of the screen.
            const planeW = Math.ceil((vw * Math.cos(rad) + vh * Math.sin(rad)) * 1.12);
            const planeH = Math.ceil((vw * Math.sin(rad) + vh * Math.cos(rad)) * 1.12);
            const gap = 8;

            const plane = document.createElement('div');
            plane.className = 'bg-rows';
            plane.style.width = `${planeW}px`;
            plane.style.height = `${planeH}px`;
            plane.style.setProperty('--bg-row-h', `${Math.max(56, Math.floor(planeH / rowCount) - gap)}px`);
            plane.style.setProperty('--bg-gap', `${gap}px`);
            bgContainer.appendChild(plane);

            for (let r = 0; r < rowCount; r++) {
                const row = document.createElement('div');
                row.className = 'bg-row' + (r % 2 ? ' is-rev' : '');
                plane.appendChild(row);

                // Measure one tile before building the strip: every tile is the
                // same fixed size, so the layout is known before any image has
                // decoded and the strip can be sized without waiting on it.
                row.appendChild(makeBgTile(bgUrls[0]));
                const tileW = row.firstElementChild.offsetWidth;
                row.innerHTML = '';
                const advance = Math.max(1, tileW + gap);

                // Each row takes a different window of the pool, so the wall
                // reads as many pictures instead of the same few repeated. A
                // small pool is repeated to fill its row; a large one is cut
                // into overlapping windows.
                const needed = Math.max(1, Math.ceil(planeW / advance));
                const tableSize = Math.min(bgUrls.length, Math.max(needed, 6));
                const start = Math.floor((r * bgUrls.length) / rowCount);
                const reps = Math.max(1, Math.ceil(planeW / (advance * tableSize)));

                for (let rep = 0; rep < reps; rep++) {
                    for (let i = 0; i < tableSize; i++) {
                        row.appendChild(makeBgTile(bgUrls[(start + i) % bgUrls.length]));
                    }
                }

                // The strip is held twice end to end, so a -50% translation
                // lands on an identical frame and the loop has no seam.
                Array.from(row.children).forEach((tile) => row.appendChild(tile.cloneNode(true)));

                const halfW = row.offsetWidth / 2;
                const speed = BG_ROW_SPEEDS[r % BG_ROW_SPEEDS.length];
                row.style.setProperty('--bg-dur', `${Math.max(30, Math.round(halfW / speed))}s`);
            }

            lastVw = vw;
            lastVh = vh;
        };

        build();

        // Settle one representative <img> per unique background URL so the wall
        // is loaded before the card opens without waiting on duplicate clones.
        const uniqueUrls = [...new Set(bgUrls)];
        const tileByUrl = new Map();
        bgContainer.querySelectorAll('img').forEach((img) => {
            const src = img.getAttribute('src');
            if (src && !tileByUrl.has(src)) tileByUrl.set(src, img);
        });
        bgLoadState.total = uniqueUrls.length;
        bgLoadState.done = 0;
        bgLoadState.emit();

        const bgSettled = uniqueUrls.length
            ? Promise.all(uniqueUrls.map((url) => new Promise((resolve) => {
                const img = tileByUrl.get(url);
                if (!img || img.complete) {
                    bgLoadState.done += 1;
                    bgLoadState.emit();
                    return resolve();
                }
                let finished = false;
                const done = () => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    bgLoadState.done += 1;
                    bgLoadState.emit();
                    resolve();
                };
                const timer = setTimeout(done, 15000);
                img.addEventListener('load', done, { once: true });
                img.addEventListener('error', done, { once: true });
            })))
            : Promise.resolve();

        // A drag or an orientation change changes the planar cover. Rebuild on
        // settle rather than on every frame of the drag.
        const scheduleBuild = () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                // A phone's URL bar showing/hiding fires resize with only a
                // small height change. Rebuilding for that would restart every
                // row mid-scroll, and the overscan already covers the few pixels
                // it costs.
                if (Math.abs(window.innerWidth - lastVw) < 2 &&
                    Math.abs(window.innerHeight - lastVh) < 140) return;
                build();
            }, 250);
        };
        window.addEventListener('resize', scheduleBuild);
        window.addEventListener('orientationchange', scheduleBuild);

        // A tier drop changes the row count; rebuild once so the wall matches.
        if (perf && typeof perf.onChange === 'function') perf.onChange(build);

        await bgSettled;
    };

    // The one authored motion moment: the projector warms up. Nothing below the
    // hero gets a scroll reveal — the tab switch and the trait bars carry that.
    window.initAnimations = () => {
        liftBootGate();
        if (!hasGsap) {
            settleHero();
            return;
        }

        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            // The stylesheet forces these visible under reduced motion; drop the
            // inline values written above so CSS is the only thing in charge.
            gsap.set(HERO_PARTS, { clearProps: 'opacity,visibility,transform,filter' });
            settleHero();
            return;
        }

        // The stage is only a container. Making it visible up front lets the
        // emitter and the character inside it land on separate beats instead of
        // the emitter being multiplied by a parent that is still at zero.
        gsap.set('.hero-character-stage', { autoAlpha: 1 });
        gsap.set('.hero-character-png', { autoAlpha: 0 });

        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        // 1. The pool of light ignites where the character is about to land.
        //    Transform stays on the children — `.emitter` carries the centring.
        tl.fromTo('.emitter', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0);
        tl.fromTo('.emitter-pool, .emitter-rim',
            { scale: 0.4, transformOrigin: '50% 50%' },
            { scale: 1, duration: 1.0, ease: 'expo.out' },
            0
        );

        // 2. COBBY resolves out of misregistration: the letters rise into place
        //    while the CSS aberration-settle keyframes pull the colour channels
        //    back into register, without a per-frame blur() raster pass.
        tl.fromTo('.name-char',
            { autoAlpha: 0, y: 36 },
            { autoAlpha: 1, y: 0, duration: 0.85, stagger: 0.035, ease: 'power4.out' },
            0.18
        );

        // 3. The character materialises onto the light. Keep the stylesheet's
        //    drop-shadow static instead of animating blur() over it every frame,
        //    which would force full-sprite re-rasterization during the entrance.
        tl.fromTo('.hero-character-png',
            { autoAlpha: 0, y: 26, scale: 0.97 },
            {
                autoAlpha: 1, y: 0, scale: 1,
                duration: isMobile ? 1.0 : 1.05,
                onStart: () => gsap.set('.hero-character-png', { clearProps: 'rotate' }),
            },
            '-=0.55'
        );

        // 4. The two instrument panels boot into place.
        tl.fromTo('.ios-widget',
            { autoAlpha: 0, y: 24, scale: 0.96 },
            {
                autoAlpha: 1, y: 0, scale: 1, duration: 0.7, stagger: 0.1,
                /* GSAP writes transform/translate/rotate beside the tween it
                   manages; clear them so the stylesheet's hand-placed rotation,
                   idle bob, and pointer transform all survive. */
                onStart: () => gsap.set('.ios-widget', { clearProps: 'rotate' }),
            },
            '-=0.62'
        );

        // 5. The social links: the one thing a stranger has to reach without
        //    scrolling. On a phone they arrive as a single bar; on a pointer
        //    device each handle is its own node and they land one after another,
        //    so the orbit assembles instead of appearing as one slab.
        //    Opacity only — the layer and the nodes carry their own transforms.
        if (window.matchMedia('(min-width: 901px)').matches) {
            // The orbit layer is only a positioning frame for the nodes, so it
            // comes up instantly and the stagger does the work.
            gsap.set('.social-dock', { autoAlpha: 1 });
            tl.fromTo('.social-link',
                { autoAlpha: 0, scale: 0.9 },
                {
                    autoAlpha: 1, scale: 1, duration: 0.45, stagger: 0.05, ease: 'back.out(1.6)',
                    onStart: () => gsap.set('.social-link', { clearProps: 'rotate' }),
                },
                '-=0.5'
            );
        } else {
            // In the bar the links are cells of one panel, so the panel is the
            // thing that arrives. Clear the per-node hidden state written above.
            gsap.set('.social-link', { clearProps: 'opacity,visibility' });
            tl.fromTo('.social-dock', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 }, '-=0.4');
        }

        // 6. And last, the invitation to keep going. The parent fades in; the
        //    chevron's endless drift is CSS on the child, so the two never fight.
        tl.fromTo('.scroll-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, '-=0.15');

        // The entrance writes transform / translate / rotate inline while it
        // animates a target. Clear them once the whole timeline has finished so
        // the stylesheet's hand-placed rotation and the idle-float / pointer
        // transforms take over; clearing mid-tween would fight the tween itself.
        tl.eventCallback('onComplete', () => {
            /* Removed with the DOM API rather than gsap.set(clearProps): GSAP
               re-reads the computed transform while clearing and bakes the CSS
               rotation / idle translate back in, which would pin both. */
            document.querySelectorAll('.ios-widget, .social-link, .hero-character-png').forEach((el) => {
                el.style.removeProperty('transform');
                el.style.removeProperty('translate');
                el.style.removeProperty('rotate');
                el.style.removeProperty('scale');
            });
            settleHero();
        });

        // The hero is a full-screen set, and letting it fall away as the visitor
        // scrolls is the only scroll-linked motion on the card.
        gsap.to('.persistent-hero', {
            opacity: 0,
            y: -60,
            scrollTrigger: {
                trigger: '.persistent-hero',
                start: 'top top',
                end: 'bottom 45%',
                scrub: true,
            },
        });
    };

    const initPongGame = () => {
        const canvas = document.getElementById('pong-canvas');
        if (!canvas) return;
        const scoreEl = document.getElementById('pong-score');
        const ctx = canvas.getContext('2d');

        // The card's accent, not the old cyan.
        const COLOR = '#00f0d4';
        const COLOR_RGB = '0,240,212';

        function resize() {
            canvas.width = canvas.offsetWidth || 300;
            canvas.height = canvas.offsetHeight || 52;
        }
        resize();
        window.addEventListener('resize', resize);

        const paddleW = 4, paddleH = 14;
        const ballSize = 3;
        let frame = 0;
        let leftPaddleY = canvas.height / 2 - paddleH / 2;
        let rightPaddleY = canvas.height / 2 - paddleH / 2;
        let ballX = canvas.width / 2, ballY = canvas.height / 2;
        let ballDX = 0.6, ballDY = 0.4;
        let leftScore = 0, rightScore = 0;

        function resetBall(winner) {
            ballX = canvas.width / 2;
            ballY = canvas.height / 2;
            ballDX = winner === 'left' ? 0.6 : -0.6;

            ballDY = (Math.random() * 0.4 + 0.3) * (Math.random() > 0.5 ? 1 : -1);
        }

        function update() {

            ballX += ballDX;
            ballY += ballDY;

            if (ballY <= 0 || ballY >= canvas.height - ballSize) {
                ballDY *= -1;
            }

        if (ballX < canvas.width * 0.5) {
            const leftTarget = ballY - paddleH / 2 + (Math.sin(frame * 0.05) * 2);
            leftPaddleY += (leftTarget - leftPaddleY) * 0.12;
        }
        leftPaddleY = Math.max(0, Math.min(canvas.height - paddleH, leftPaddleY));

        if (ballX > canvas.width * 0.5) {
            const rightTarget = ballY - paddleH / 2 + (Math.cos(frame * 0.04) * 3);
            rightPaddleY += (rightTarget - rightPaddleY) * 0.06;
        }
        rightPaddleY = Math.max(0, Math.min(canvas.height - paddleH, rightPaddleY));

            if (ballX <= paddleW + 2) {
                if (ballY + ballSize >= leftPaddleY && ballY <= leftPaddleY + paddleH) {
                    ballDX = Math.abs(ballDX);

                    const impactY = (ballY + ballSize / 2) - (leftPaddleY + paddleH / 2);
                    ballDY = impactY * 0.12;

                    if (Math.abs(ballDY) > 0.7) ballDY = Math.sign(ballDY) * 0.7;
                    if (Math.abs(ballDY) < 0.3) ballDY = Math.sign(ballDY || 1) * 0.3;
                    ballX = paddleW + 2;
                } else if (ballX <= 0) {
                    rightScore++;
                    updateScore();
                    resetBall('right');
                }
            }

            if (ballX >= canvas.width - paddleW - ballSize - 2) {
                if (ballY + ballSize >= rightPaddleY && ballY <= rightPaddleY + paddleH) {
                    ballDX = -Math.abs(ballDX);

                    const impactY = (ballY + ballSize / 2) - (rightPaddleY + paddleH / 2);
                    ballDY = impactY * 0.12;

                    if (Math.abs(ballDY) > 0.7) ballDY = Math.sign(ballDY) * 0.7;
                    if (Math.abs(ballDY) < 0.3) ballDY = Math.sign(ballDY || 1) * 0.3;
                    ballX = canvas.width - paddleW - ballSize - 2;
                } else if (ballX >= canvas.width) {
                    leftScore++;
                    updateScore();
                    resetBall('left');
                }
            }

            if (Math.abs(ballDX) > 4) ballDX = Math.sign(ballDX) * 4;
        }

        function updateScore() {
            if (scoreEl) scoreEl.textContent = `PLAYER ${leftScore} | BOT ${rightScore}`;
        }

        function draw() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            for (let i = 0; i < canvas.height; i += 4) {
                ctx.fillStyle = 'rgba(0,0,0,0.15)';
                ctx.fillRect(0, i, canvas.width, 2);
            }

            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = `rgba(${COLOR_RGB}, 0.2)`;
            ctx.beginPath();
            ctx.moveTo(canvas.width / 2, 0);
            ctx.lineTo(canvas.width / 2, canvas.height);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = COLOR;

            ctx.fillRect(2, leftPaddleY, paddleW, paddleH);
            ctx.fillRect(canvas.width - paddleW - 2, rightPaddleY, paddleW, paddleH);

            ctx.fillRect(ballX, ballY, ballSize, ballSize);

            ctx.shadowBlur = 8;
            ctx.shadowColor = COLOR;
        }

        function loop() {
            frame++;
            update();
            draw();
        }

        if (typeof gsap !== 'undefined') {
            gsap.ticker.add(loop);
        }
    };

    // -----------------------------------------------------------------------
    // Apply image config to all data-image-key elements in the page
    // -----------------------------------------------------------------------
    const applyImageConfig = () => {
        const resolveKey = (key) => {
            if (key.startsWith('event')) {
                const idx = parseInt(key.replace('event', ''), 10);
                return IMAGES.events[idx] || '';
            }
            return IMAGES[key] || '';
        };

        document.querySelectorAll('[data-image-key]').forEach(el => {
            const key = el.getAttribute('data-image-key');
            const url = resolveKey(key);
            if (!url) return;

            if (el.tagName === 'IMG') {
                el.src = url;
            }

            // For elements that open in the modal on click (hero stage, ref sheet wrappers)
            if (el.getAttribute('role') === 'button' || el.classList.contains('hero-character-stage')) {
                const imgKey = el.tagName === 'IMG' ? key : el.getAttribute('data-image-key');
                const modalUrl = (imgKey === 'hero') ? IMAGES.heroFull : url;
                el.setAttribute('onclick', `openModal('${modalUrl}')`);
            }
        });

        document.querySelectorAll('[data-model-key]').forEach(el => {
            const url = IMAGES[el.getAttribute('data-model-key')];
            if (url) el.setAttribute('src', url);
        });
    };

    // -----------------------------------------------------------------------
    // Cobbie ref sheet toggle (View A / View B)
    // -----------------------------------------------------------------------
    // Each bubble swaps the ref sheet image and the 3D model together. The
    // sheet flips edge-on, changes once the new image has loaded, then flips
    // back; the model's own spin-swap lives on the scene (duo.swapModel).
    const COBBIE_VARIANTS = {
        1: { ref: 'cobbieRef1', model: 'cobbieModel3d' },
        2: { ref: 'cobbieRef2', model: 'cobbieKemoModel3d' },
    };

    const initCobbieToggle = () => {
        const duo = document.getElementById('cobbie-scene');
        const buttons = document.querySelectorAll('.variant-bubble');
        const wrapper = document.getElementById('cobbie-ref-wrapper');
        const img = document.getElementById('cobbie-ref-img');
        if (!buttons.length || !wrapper || !img) return;

        const animate = hasGsap && !reduceMotion;
        let current = '1';
        let busy = false;

        const loadImage = (url) => new Promise((resolve) => {
            const probe = new Image();
            probe.onload = probe.onerror = () => resolve();
            probe.src = url;
        });

        const swapSheet = async (url, key) => {
            const apply = () => {
                img.src = url;
                wrapper.setAttribute('data-image-key', key);
                wrapper.setAttribute('onclick', `openModal('${url}')`);
            };
            if (!animate) { apply(); return; }
            const ready = loadImage(url);
            await gsap.to(wrapper, {
                rotateY: 90, scale: 0.94, filter: 'brightness(1.8) saturate(0.4)',
                duration: 0.32, ease: 'power2.in', transformPerspective: 1000,
            });
            await ready;
            apply();
            gsap.set(wrapper, { rotateY: -90 });
            await gsap.to(wrapper, {
                rotateY: 0, scale: 1, filter: 'brightness(1) saturate(1)',
                duration: 0.55, ease: 'back.out(1.6)',
            });
            gsap.set(wrapper, { clearProps: 'filter' });
        };

        buttons.forEach(btn => {
            btn.addEventListener('click', async () => {
                const variant = btn.dataset.refVariant;
                if (variant === current || busy) return;
                const v = COBBIE_VARIANTS[variant];
                if (!v) return;
                busy = true;
                current = variant;

                buttons.forEach(b => {
                    const isActive = b === btn;
                    b.classList.toggle('is-active', isActive);
                    b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
                });
                if (animate) {
                    gsap.fromTo(btn, { scale: 0.8 }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.45)' });
                }

                try {
                    await Promise.all([
                        swapSheet(IMAGES[v.ref], v.ref),
                        duo?.swapModel?.(IMAGES[v.model]),
                    ]);
                } finally {
                    busy = false;
                }
            });
        });
    };

    // -----------------------------------------------------------------------
    // Ref sheet scenes: a 3D model, a stacked name and a tilted ref sheet box
    // that all move with the scroll. Cobby sits on the left; Cobbie is the
    // mirror image, with the model and name on the right.
    // -----------------------------------------------------------------------
    const REF_SCENES = [
        // defaultView is the resting camera angle. Tune it by opening the page
        // with ?tune3d=<name>, dragging the model, and pressing "copy for code".
        { name: 'cobby', duo: '#cobby-scene', side: 1, defaultView: { theta: -3.5, phi: 107.3 } },
        {
            name: 'cobbie', duo: '#cobbie-scene', side: -1, defaultView: { theta: -6, phi: 99 },
            // Other models the scene can swap to, each with its own resting angle.
            variants: [
                { name: 'cobbie-kemo', model: 'cobbieKemoModel3d', defaultView: { theta: -23.5, phi: 105.6 } },
            ],
        },
    ];

    // Shared feel for every scene. The spin is driven by scroll position, not
    // time: scroll slowly and it turns slowly, stop halfway and it stays half
    // turned. The scroll value is eased every frame for a Locomotive-style
    // glide, and a small mouse tilt is added on top.
    const TILT_TURN = 14;
    const TILT_LIFT = 4;
    // Section progress (0 = just entering at the bottom, 1 = gone off the
    // top) at which the spin-in ends and the spin-out begins.
    const IN_END = 0.4;
    const OUT_START = 0.62;
    const SPIN_IN = 360;
    const SPIN_OUT = 200;
    const GLIDE = 0.09;
    const LETTER_STAGGER = 0.035;
    // Ref sheet box: resting turn and lean in degrees, and how far the mouse
    // can lean it on top of that. The turn is mirrored on right-hand scenes.
    const BOX_TURN = -16;
    const BOX_LEAN = 3;
    const BOX_TILT = 5;

    const viewKey = (cfg) => `${cfg.name}_model_view`;
    const loadView = (cfg) => {
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(viewKey(cfg))); } catch (err) { /* ignore bad value */ }
        return { ...cfg.defaultView, ...(saved || {}) };
    };

    const initRefScene = (cfg) => {
        const duo = document.querySelector(cfg.duo);
        if (!duo) return;
        const side = cfg.side;

        const viewer = duo.querySelector('model-viewer');
        const panel = viewer?.closest('.refsheet-model-panel');
        const hasModel = !!viewer?.getAttribute('src');
        // No model file yet (or it failed to load): drop the slot rather than
        // leave a poster spinning forever.
        const hidePanel = () => { if (panel) panel.hidden = true; };
        if (!hasModel) hidePanel();
        else viewer.addEventListener('error', hidePanel);

        // Each model keeps its own resting angle; swapping models swaps it too.
        const views = new Map();
        if (hasModel) views.set(viewer.getAttribute('src'), loadView(cfg));
        (cfg.variants || []).forEach(v => views.set(IMAGES[v.model], loadView(v)));
        let view = loadView(cfg);
        let FRONT = view.theta;
        const useView = (url) => {
            view = views.get(url) || view;
            FRONT = view.theta;
        };
        let lastOrbit = '';
        const setOrbit = (theta, phi) => {
            if (!hasModel) return;
            const next = `${theta.toFixed(2)}deg ${phi.toFixed(2)}deg 105%`;
            if (next === lastOrbit) return;
            lastOrbit = next;
            viewer.cameraOrbit = next;
            // Skip model-viewer's own easing so the camera follows exactly.
            viewer.jumpCameraToGoal?.();
        };
        // The poster dismisses itself once the .glb has rendered. The boot
        // loader also sets every viewer to eager, so the models are already
        // downloading by the time the section scrolls in and this is a no-op.
        const reveal = () => { if (hasModel) viewer.dismissPoster?.(); };

        const tune = new URLSearchParams(location.search).get('tune3d');
        const tuneName = tune === null ? null : (tune || 'cobby');
        const tuneVariant = (cfg.variants || []).find(v => v.name === tuneName);
        if (hasModel && (tuneName === cfg.name || tuneVariant)) {
            if (tuneVariant) {
                const url = IMAGES[tuneVariant.model];
                viewer.loading = 'eager';
                viewer.setAttribute('src', url);
                useView(url);
            }
            initModelTuner(viewer, duo, tuneVariant || cfg);
            setOrbit(FRONT, view.phi);
            reveal();
            return;
        }

        // Variant switching (Cobbie's A/B) calls duo.swapModel(url). Without
        // motion it is a plain source swap; the animated version replaces it
        // further down.
        duo.swapModel = async (url) => {
            if (!hasModel || !url) return;
            viewer.loading = 'eager';
            viewer.setAttribute('src', url);
            useView(url);
            setOrbit(FRONT, view.phi);
        };

        if (reduceMotion || !hasGsap || !window.ScrollTrigger) {
            setOrbit(FRONT, view.phi);
            reveal();
            return;
        }

        const nameEl = duo.querySelector('.refsheet-name');
        const bubbles = duo.querySelector('.variant-bubbles');
        const kindEl = nameEl?.querySelector('.char-kind');
        const letters = nameEl ? [...nameEl.querySelectorAll('.char-letter')] : [];
        const box = duo.querySelector('.refsheet-container');
        const anchor = hasModel ? viewer : (box || duo);

        const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
        const scroll = { p: 0, target: 0 };
        // Variant swap: `show` fades/scales the model on top of the scroll
        // presence, `spin` adds a quick extra turn while it changes.
        const swap = { show: 1, spin: 0 };
        let swapping = false;
        let lastPresence = 0;
        const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
        const easeOut = gsap.parseEase('power2.out');
        const easeIn = gsap.parseEase('power2.in');
        let lastLook = '';
        let lastP = -1;
        let lastBox = '';

        const frame = () => {
            scroll.p += (scroll.target - scroll.p) * GLIDE;
            tilt.x += (tilt.tx - tilt.x) * 0.08;
            tilt.y += (tilt.ty - tilt.y) * 0.08;

            const p = scroll.p;
            const enter = easeOut(gsap.utils.clamp(0, 1, p / IN_END));
            const leave = easeIn(gsap.utils.clamp(0, 1, (p - OUT_START) / (1 - OUT_START)));
            const presence = enter * (1 - leave);
            lastPresence = presence;

            if (hasModel) {
                const look = `${presence.toFixed(3)}|${swap.show.toFixed(3)}`;
                if (look !== lastLook) {
                    lastLook = look;
                    gsap.set(viewer, {
                        autoAlpha: presence * swap.show,
                        scale: (0.9 + 0.1 * presence) * (0.7 + 0.3 * swap.show),
                        y: 24 * (1 - enter) - 16 * leave + 30 * (1 - swap.show),
                    });
                }
            }

            if (Math.abs(p - lastP) > 0.0002) {
                lastP = p;
                // Slow drift against the scroll: the name lags, the box leads,
                // which gives the section depth while it passes.
                const drift = p - 0.5;

                letters.forEach((el, i) => {
                    const li = easeOut(gsap.utils.clamp(0, 1, (p - i * LETTER_STAGGER) / (IN_END * 0.85)));
                    const lo = easeIn(gsap.utils.clamp(0, 1,
                        (p - OUT_START - i * LETTER_STAGGER) / (1 - OUT_START - 0.15)));
                    gsap.set(el, {
                        autoAlpha: li * (1 - lo),
                        yPercent: 70 * (1 - li) - 70 * lo,
                        rotateX: -70 * (1 - li) + 50 * lo,
                        transformPerspective: 500,
                    });
                });
                if (kindEl) {
                    const ki = easeOut(gsap.utils.clamp(0, 1, (p - 0.12) / (IN_END * 0.7)));
                    gsap.set(kindEl, { autoAlpha: ki * (1 - leave), y: 30 * (1 - ki) });
                }
                if (nameEl) gsap.set(nameEl, { y: drift * -90 });
            }

            if (box) {
                // Resting 3D angle: hinged on the edge away from the model, the
                // near edge turns back behind it. It swings in from that far
                // side, and the mouse leans it toward the cursor.
                const bi = easeOut(gsap.utils.clamp(0, 1, (p - 0.04) / IN_END));
                const rotY = side * (BOX_TURN - 14 * (1 - bi) + 6 * leave) + tilt.x * BOX_TILT * presence;
                const rotX = BOX_LEAN - tilt.y * BOX_TILT * 0.6 * presence;
                const boxKey = `${p.toFixed(4)}|${rotY.toFixed(2)}|${rotX.toFixed(2)}`;
                if (boxKey !== lastBox) {
                    lastBox = boxKey;
                    gsap.set(box, {
                        autoAlpha: 0.15 + 0.85 * bi * (1 - leave * 0.85),
                        x: side * (70 * (1 - bi) + 40 * leave),
                        y: (p - 0.5) * 50,
                        rotateY: rotY,
                        rotateX: rotX,
                        transformPerspective: 1400,
                        transformOrigin: side > 0 ? '100% 50%' : '0% 50%',
                    });
                    // The A/B bubbles ride along with the box, arriving just after it.
                    if (bubbles) {
                        const bb = easeOut(gsap.utils.clamp(0, 1, (p - 0.1) / IN_END));
                        gsap.set(bubbles, {
                            autoAlpha: bb * (1 - leave),
                            x: side * (40 * (1 - bb) + 30 * leave),
                            y: (p - 0.5) * 50,
                        });
                    }
                }
            }

            // Mirrored scenes spin the other way. Orbiting the camera toward
            // the cursor turns the model away from it, so the camera goes the
            // opposite way.
            const angle = FRONT - side * SPIN_IN * (1 - enter) + side * SPIN_OUT * leave + side * swap.spin;
            setOrbit(angle - tilt.x * TILT_TURN * presence, view.phi - tilt.y * TILT_LIFT * presence);
        };

        const onPointer = (e) => {
            const r = anchor.getBoundingClientRect();
            const cx = r.left + r.width / 2;
            const cy = r.top + r.height / 2;
            tilt.tx = gsap.utils.clamp(-1, 1, (e.clientX - cx) / (window.innerWidth / 2));
            tilt.ty = gsap.utils.clamp(-1, 1, (e.clientY - cy) / (window.innerHeight / 2));
        };
        const resetTilt = () => { tilt.tx = 0; tilt.ty = 0; };

        // The frame loop and mouse listener only run while the section is
        // anywhere on screen; the loop keeps going until the glide settles.
        let running = false;
        let onScreen = false;
        const tick = () => {
            frame();
            const settled = Math.abs(scroll.target - scroll.p) < 0.0005
                && Math.abs(tilt.tx - tilt.x) < 0.001
                && Math.abs(tilt.ty - tilt.y) < 0.001;
            if (!onScreen && settled && !swapping) stopLoop();
        };
        const startLoop = () => {
            if (running) return;
            running = true;
            gsap.ticker.add(tick);
            if (canHover) {
                window.addEventListener('pointermove', onPointer, { passive: true });
                document.addEventListener('pointerleave', resetTilt);
            }
        };
        const stopLoop = () => {
            if (!running) return;
            running = false;
            gsap.ticker.remove(tick);
            window.removeEventListener('pointermove', onPointer);
            document.removeEventListener('pointerleave', resetTilt);
        };

        if (hasModel) gsap.set(viewer, { autoAlpha: 0, scale: 0.9, y: 24, transformOrigin: '50% 60%' });
        frame();

        // Animated variant swap: spin away and shrink, change the .glb, wait
        // for it to load, then spin back in. A burst on the aura covers the cut.
        // Resolves on load or error, or after a timeout so a stalled download
        // can never lock the A/B bubbles.
        const waitForLoad = (ms = 20000) => new Promise((resolve) => {
            let timer;
            const done = () => {
                clearTimeout(timer);
                viewer.removeEventListener('load', done);
                viewer.removeEventListener('error', done);
                resolve();
            };
            timer = setTimeout(done, ms);
            viewer.addEventListener('load', done);
            viewer.addEventListener('error', done);
        });
        duo.swapModel = async (url) => {
            if (!hasModel || !url || viewer.getAttribute('src') === url) return;
            swapping = true;
            startLoop();
            panel?.classList.add('is-swapping');
            gsap.killTweensOf(swap);
            try {
                await gsap.to(swap, { show: 0, spin: 160, duration: 0.45, ease: 'power2.in' });
                const loaded = waitForLoad();
                // A new src has to be loaded eagerly: `loading="lazy"` holds it
                // until the section scrolls back into view, so the swap would
                // sit blank for as long as the visitor stays where they are.
                viewer.loading = 'eager';
                viewer.setAttribute('src', url);
                useView(url);
                await loaded;

                swap.spin = -200;
                await gsap.to(swap, { show: 1, spin: 0, duration: 0.9, ease: 'expo.out' });
            } finally {
                swap.show = 1;
                panel?.classList.remove('is-swapping');
                swapping = false;
            }
        };

        // A model that finishes downloading after the visitor has already
        // scrolled in missed its scroll spin, so it gets a short spin-in of its
        // own instead of popping into place.
        if (hasModel) {
            viewer.addEventListener('load', () => {
                if (onScreen) reveal();
                if (swapping || !onScreen || lastPresence < 0.05) return;
                gsap.killTweensOf(swap);
                swap.spin = -240;
                swap.show = 0;
                gsap.to(swap, { show: 1, duration: 0.6, ease: 'power2.out' });
                gsap.to(swap, { spin: 0, duration: 1.2, ease: 'expo.out' });
            });
        }

        ScrollTrigger.create({
            trigger: duo,
            start: 'top bottom',
            end: 'bottom top',
            onUpdate: (self) => {
                scroll.target = self.progress;
                // A fast flick can jump right over the section without it ever
                // counting as on screen. Off screen there is nothing to glide,
                // so snap, or the next visit replays the whole jump.
                if (!running) {
                    scroll.p = self.progress;
                    frame();
                }
            },
            onToggle: (self) => {
                onScreen = self.isActive;
                if (onScreen) {
                    // Arriving from off screen, start at the edge it came in
                    // from, so even a flick deep into the section plays the
                    // spin-in rather than skipping to the middle.
                    if (!running) {
                        scroll.p = self.direction > 0 ? 0 : 1;
                        frame();
                    }
                    reveal();
                    startLoop();
                } else {
                    resetTilt();
                }
            },
            onRefresh: (self) => {
                scroll.target = self.progress;
                scroll.p = self.progress;
                frame();
            },
        });
    };

    // ?tune3d=<name> — drag that model by hand, then save the angle it should
    // rest at. A bare ?tune3d tunes Cobby.
    const initModelTuner = (viewer, duo, cfg) => {
        const key = viewKey(cfg);
        const defaults = cfg.defaultView;
        const panel = viewer.closest('.refsheet-model-panel');
        if (panel) panel.classList.add('is-tuning');
        viewer.setAttribute('camera-controls', '');
        viewer.setAttribute('interaction-prompt', 'none');
        viewer.setAttribute('disable-zoom', '');
        viewer.setAttribute('disable-pan', '');

        const ui = document.createElement('div');
        ui.className = 'model-tuner hud';
        ui.innerHTML = `
            <p class="model-tuner-title">${cfg.name} · 3d model angle</p>
            <p class="model-tuner-hint">drag the model to face the way you want</p>
            <output class="model-tuner-readout" aria-live="polite"></output>
            <div class="model-tuner-actions">
                <button type="button" data-act="save">save</button>
                <button type="button" data-act="copy">copy for code</button>
                <button type="button" data-act="reset">reset</button>
            </div>`;
        document.body.appendChild(ui);
        const readout = ui.querySelector('.model-tuner-readout');

        const toDeg = (rad) => rad * 180 / Math.PI;
        const current = () => {
            const o = viewer.getCameraOrbit();
            let theta = toDeg(o.theta) % 360;
            if (theta > 180) theta -= 360;
            if (theta < -180) theta += 360;
            return { theta: Math.round(theta * 10) / 10, phi: Math.round(toDeg(o.phi) * 10) / 10 };
        };
        const update = () => {
            const v = current();
            readout.textContent = `turn ${v.theta}° · tilt ${v.phi}°`;
        };
        viewer.addEventListener('camera-change', update);
        viewer.addEventListener('load', update);

        ui.addEventListener('click', async (e) => {
            const act = e.target.closest('button')?.dataset.act;
            if (!act) return;
            const v = current();
            if (act === 'save') {
                localStorage.setItem(key, JSON.stringify(v));
                window.showToast?.(`saved on this browser: turn ${v.theta}°, tilt ${v.phi}°`);
            } else if (act === 'copy') {
                const line = `defaultView: { theta: ${v.theta}, phi: ${v.phi} }`;
                try {
                    await navigator.clipboard.writeText(line);
                    window.showToast?.(`copied — paste it over ${cfg.name}'s defaultView in js/main.js`);
                } catch (err) {
                    window.prompt(`copy this over ${cfg.name}'s defaultView in js/main.js`, line);
                }
            } else if (act === 'reset') {
                localStorage.removeItem(key);
                viewer.cameraOrbit = `${defaults.theta}deg ${defaults.phi}deg 105%`;
                viewer.jumpCameraToGoal?.();
                window.showToast?.('reset to default angle');
            }
        });

        duo.scrollIntoView({ block: 'center' });
        update();
    };

    window.__cobbyMedia = IMAGES;
    applyImageConfig();
    initCobbieToggle();
    handleSpecialGreet();
    bgLoadState.promise = initBgSlideshow();
    REF_SCENES.forEach(initRefScene);
    // initAnimations() is called by the boot screen when the visitor takes the
    // arrow, so the entrance plays in front of them rather than behind it.
    if (!isMobile) initPongGame();

    // The gallery is a same-origin sub-app, so its height can be read directly.
    // A fixed iframe height would leave a dead zone under a short gallery and
    // clip a long one, so the frame is fitted to the document inside it and
    // re-fitted whenever that document's body changes size.
    const galleryFrame = document.querySelector('.gallery-iframe');
    if (galleryFrame) {
        const fitGallery = () => {
            const doc = galleryFrame.contentDocument;
            if (!doc || !doc.body) return;
            galleryFrame.style.height = `${Math.max(doc.body.scrollHeight, 480)}px`;
        };
        window.__fitGallery = fitGallery;
        galleryFrame.addEventListener('load', () => {
            fitGallery();
            try {
                new ResizeObserver(fitGallery).observe(galleryFrame.contentDocument.body);
            } catch (err) { /* older browsers: the load-time fit still applies */ }
        });
    }

    window.addEventListener('resize', () => {
        if (lenis) lenis.resize();
        if (window.ScrollTrigger) ScrollTrigger.refresh();
    });

    /* ==========================================================================
       HUD toast — the card's one feedback channel. A copied handle and a refused
       clipboard write both speak through it. Built up front and marked as a live
       region, because one created at the moment of the first message is never
       announced.
       ========================================================================== */

    const toast = document.createElement('div');
    toast.className = 'hud-toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);

    let toastTimer;
    window.showToast = function (msg) {
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
    };
});

/* ==========================================================================
   Boot screen. The loading screen is Cobby's compact introduction: an ASCII
   wordmark that fills with the holo gradient as the real assets settle, three
   lines of who this is, and one arrow into the card.

   The bar tracks every panel, not just the first screen: fonts and hero art,
   then the reference sheets, the travel posters, the gaming art, the gallery
   sub-app and both .glb scenes. The arrow stays inert until all of it has
   settled, so a tab opened behind it is already finished. The only escape
   hatch is a 10s ceiling — a stalled CDN must not hold the visit forever —
   and the arrow is the one thing on this screen that unlocks.
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    const loader = document.getElementById('global-loader');
    const msgEl = document.getElementById('loader-message');
    const pctEl = document.getElementById('loader-percent');
    const litEl = document.getElementById('boot-art-lit');
    const enterBtn = document.getElementById('boot-enter');
    const langBtn = document.getElementById('boot-lang');
    const veilEl = document.getElementById('boot-unveil');

    if (!loader) {
        if (window.initAnimations) window.initAnimations();
        else { liftBootGate(); settleHero(); }
        return;
    }

    const ua = navigator.userAgent.toLowerCase();
    const isBot = ua.includes('lighthouse') || ua.includes('googlebot') || ua.includes('pagespeed');

    // Unlock ceiling: if the connection is slow and assets are still streaming
    // after 8 seconds, the enter button unlocks so the visitor is never stuck.
    const ENTRY_UNLOCK_TIME = 8000;

    /* The pixel dissolve. Canvas rather than a few hundred animated DOM cells:
       one surface, one rAF loop, and every cell's alpha computed continuously,
       so the wave is smooth instead of a stack of staggered transitions.

       Timeline, from the click:
         0-120ms    the pixel field fades in over the readout
         ~180ms     the loader steps aside and the entrance starts underneath
         200-760ms  the field dissolves on a soft diagonal

       Returns false when it cannot run (no 2d context, reduced motion) and the
       caller opens the card directly. */
    const runUnveil = (onCovered) => {
        if (!veilEl || !veilEl.getContext) return false;
        const ctx = veilEl.getContext('2d');
        if (!ctx) return false;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;

        const w = window.innerWidth;
        const h = window.innerHeight;
        // Solid, axis-aligned blocks need no extra resolution; a 1x surface
        // keeps the allocation small enough to happen inside the click.
        veilEl.width = w;
        veilEl.height = h;

        const size = w < 700 ? 34 : 48;
        const cols = Math.ceil(w / size);
        const rows = Math.ceil(h / size);
        const span = Math.max(1, cols + rows - 2);
        const cells = [];
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                // A deterministic jitter breaks the ruler edge without making
                // the wave random; the fade window below softens it.
                const jitter = (((x * 37 + y * 61) % 9) / 8 - 0.5) * 0.1;
                cells.push({
                    x: x * size,
                    y: y * size,
                    w: Math.min(size, w - x * size),
                    h: Math.min(size, h - y * size),
                    th: ((x + y) / span) * 0.72 + jitter,
                });
            }
        }

        const COVER_MS = 120;
        const WAVE_START = 200;
        const WAVE_MS = 560;
        // Narrow enough that the wave reads as a moving edge of pixels rather
        // than a uniform dimming of the whole screen; wide enough that each
        // block still eases over ~120ms instead of popping.
        const FADE = 0.22;
        const start = performance.now();

        let covered = false;
        const reveal = () => {
            if (covered) return;
            covered = true;
            onCovered();
        };

        // A background tab pauses rAF, so the loader would never step aside.
        // The timer is the guarantee; the frame loop is the animation.
        setTimeout(reveal, COVER_MS + 60);

        const finish = () => {
            ctx.clearRect(0, 0, w, h);
            veilEl.style.opacity = '0';
            // Drop the backing store: ~5MB on a 1440x900 window that would
            // otherwise sit around for the life of the page.
            veilEl.width = 0;
            veilEl.height = 0;
        };

        const frame = (now) => {
            const t = now - start;
            const p = (t - WAVE_START) / WAVE_MS;

            // Checked before anything is painted, so a tab that was asleep at
            // the start cannot flash an opaque canvas over the finished card.
            if (p >= 1.04) {
                finish();
                return;
            }

            veilEl.style.opacity = String(Math.min(1, t / COVER_MS));
            if (t >= COVER_MS + 60) reveal();

            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = '#04050b';
            ctx.globalAlpha = 1;

            for (let i = 0; i < cells.length; i++) {
                const c = cells[i];
                let a = 1;
                if (p > 0) {
                    const local = (p - c.th) / FADE;
                    if (local >= 1) continue;
                    if (local > 0) a = 1 - local;
                }
                if (a === 1) {
                    ctx.fillRect(c.x, c.y, c.w, c.h);
                } else {
                    // Hold the block solid, then ease its alpha out.
                    ctx.globalAlpha = a * a * (3 - 2 * a);
                    ctx.fillRect(c.x, c.y, c.w, c.h);
                    ctx.globalAlpha = 1;
                }
            }
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
        return true;
    };

    let entered = false;
    // Raised by arm() once the readout is complete (or the ceiling expires).
    // Nothing on this screen opens the card before then.
    let armed = false;
    const enter = () => {
        if (entered || !armed) return;
        entered = true;
        document.removeEventListener('keydown', trapFocus);
        document.removeEventListener('keydown', onBootKey);

        // The arrow's click is the gesture the browser wants before it will
        // allow sound, so hand it to the pod now: the mix starts as the card
        // opens instead of waiting for a second tap. Must stay synchronous
        // inside the click for the activation to count.
        if (window.startPodMusic) window.startPodMusic();

        const open = (instantRetire) => {
            loader.classList.add('hidden');
            // Retire it from the render tree once covered or faded out so its
            // animations and scanlines stop compositing underneath the hero.
            if (instantRetire) loader.classList.add('retired');
            else setTimeout(() => loader.classList.add('retired'), 750);
            if (window.initAnimations) window.initAnimations();
            else { liftBootGate(); settleHero(); }
        };

        if (!runUnveil(() => open(true))) open(false);
    };

    // The boot screen is modal, so Tab must not reach the card behind it. Tab
    // cycles the controls that live on it — the language key at first, then
    // the way in once it unlocks.
    const trapFocus = (e) => {
        if (e.key !== 'Tab') return;
        // The arrow is disabled until the readout is complete; a disabled
        // control cannot take focus, so it must not be a stop yet.
        const stops = [...loader.querySelectorAll('button')].filter((b) => !b.disabled);
        e.preventDefault();
        if (!stops.length) return;
        const at = stops.indexOf(document.activeElement);
        const step = e.shiftKey ? -1 : 1;
        stops[(at + step + stops.length) % stops.length].focus({ preventScroll: true });
    };
    document.addEventListener('keydown', trapFocus);

    // A terminal's continue key, once the arrow is unlocked. Enter on the
    // focused button also lands here, and enter() is idempotent, so the two
    // paths cannot double-fire.
    function onBootKey(e) {
        if (entered || !armed || (e.key !== 'Enter' && e.key !== 'ArrowDown')) return;
        e.preventDefault();
        enter();
    }
    document.addEventListener('keydown', onBootKey);

    // The arrow is a destination, not a skip: disabled until the readout is
    // complete, so the card can never open onto half-downloaded panels.
    const setEnterEnabled = (on) => {
        if (!enterBtn) return;
        enterBtn.disabled = !on;
        enterBtn.setAttribute('aria-disabled', on ? 'false' : 'true');
    };
    setEnterEnabled(false);

    if (enterBtn) enterBtn.addEventListener('click', enter);

    // The intro exists in both languages; this key flips the whole document so
    // the card opens in the language the visitor chose on the boot screen.
    if (langBtn) {
        langBtn.addEventListener('click', () => {
            if (window.toggleLang) window.toggleLang();
            const vi = document.body.classList.contains('lang-vi');
            langBtn.setAttribute('aria-label', vi ? 'Switch language to English' : 'Switch language to Vietnamese');
        });
    }

    // The screen is fully operable from here: arrow, language key, keyboard.
    // The failsafe near the top of this file defers to this flag, so a healthy
    // intro is never torn away while someone is still reading it.
    window.__cobbyBootLive = true;

    if (isBot) {
        // Crawlers do not wait for a hero entrance; they get the finished card
        // immediately. arm() is what unlocks enter(), so raise it by hand.
        armed = true;
        setEnterEnabled(true);
        enter();
        return;
    }

    // Each entry task reports its own 0..1 progress and updates its live state
    // pill on the boot screen. Everything a tab needs to look finished belongs
    // here — fonts and hero first, then ref sheets (both variants), gaming art,
    // travel posters/thumbs, the gallery sub-app, the background wall, and all
    // three .glb models — so switching tabs after ready shows finished content.
    const setLoaderMessage = (en, vi) => {
        if (!msgEl) return;
        msgEl.innerHTML = `<span lang="en">${en}</span><span lang="vi">${vi}</span>`;
    };

    const setTaskState = (key, state, val) => {
        const row = loader.querySelector(`.boot-state[data-task="${key}"]`);
        if (!row) return;
        row.dataset.state = state;
        const valEl = row.querySelector('.boot-state-val');
        if (valEl && val !== undefined) valEl.textContent = val;
    };

    const tasks = [];
    const addTask = (key, weight, run) => {
        const task = { key, weight, p: 0, warned: false, settled: false };
        const report = (p, valText) => {
            if (task.settled) return;
            task.p = Math.max(task.p, Math.min(1, p || 0));
            if (valText !== undefined) setTaskState(key, 'loading', valText);
        };
        const warn = (valText) => {
            task.warned = true;
            setTaskState(key, 'warn', valText || '!');
        };
        setTaskState(key, 'loading', '…');
        task.done = Promise.resolve()
            .then(() => run(report, warn))
            .catch(() => { warn('!'); })
            .then((finalVal) => {
                task.settled = true;
                task.p = 1;
                if (!task.warned) {
                    setTaskState(key, 'done', typeof finalVal === 'string' ? finalVal : 'ok');
                }
            });
        tasks.push(task);
    };

    /* Wait on the actual DOM <img> elements inside a section (plus any off-DOM
       variant URLs) so every image has genuinely fired load/error and decoded
       into the element before its tab or toggle is clicked. */
    const settleImages = (nodes, extraUrls, report) => new Promise((resolve) => {
        const imgs = (nodes || []).filter((n) => n && n.tagName === 'IMG');
        const urls = (extraUrls || []).filter(Boolean);
        const total = imgs.length + urls.length;
        if (!total) {
            report(1, 'ok');
            return resolve('ok');
        }

        let done = 0;
        report(0, `0/${total}`);
        const tick = () => {
            done += 1;
            report(done / total, `${done}/${total}`);
            if (done >= total) resolve(`${total}/${total}`);
        };

        imgs.forEach((img) => {
            img.loading = 'eager';
            const src = img.getAttribute('src') || img.getAttribute('data-src');
            if (!src) { tick(); return; }
            if (img.complete) { tick(); return; }
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                clearTimeout(timer);
                tick();
            };
            const timer = setTimeout(finish, 15000);
            img.addEventListener('load', finish, { once: true });
            img.addEventListener('error', finish, { once: true });
        });

        urls.forEach((url) => {
            const probe = new Image();
            probe.decoding = 'async';
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                clearTimeout(timer);
                tick();
            };
            const timer = setTimeout(finish, 15000);
            probe.addEventListener('load', finish, { once: true });
            probe.addEventListener('error', finish, { once: true });
            probe.src = url;
            if (probe.complete) finish();
        });
    });

    addTask('core', 0.05, async (report) => {
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        report(1, 'ok');
        return 'ok';
    });

    addTask('fursona', 0.15, (report) => {
        const hero = document.querySelector('.hero-character-png');
        const tabImgs = [...document.querySelectorAll('#tab-fursona img')];
        const allImgs = hero ? [hero, ...tabImgs] : tabImgs;
        const extra = [window.__cobbyMedia?.cobbieRef2];
        return settleImages(allImgs, extra, report);
    });

    addTask('gaming', 0.12, (report) => {
        const imgs = [...document.querySelectorAll('#tab-gaming img')];
        return settleImages(imgs, [], report);
    });

    addTask('travel', 0.10, (report) => {
        const imgs = [...document.querySelectorAll('#tab-travel img')];
        return settleImages(imgs, [], report);
    });

    /* The gallery is a same-origin sub-app in an iframe. Its script fetches
       Supabase, then marks `dataset.galleryReady = "1"` once cards are in the
       DOM; we wait for that signal, then warm only the first screenful of
       thumbnails so the boot screen never stalls behind hundreds of photos. */
    const GALLERY_WARM_COUNT = 8;
    const galleryFrame = document.querySelector('.gallery-iframe');
    const warmGallery = (frame, report) => new Promise((resolve) => {
        let doc = null;
        try { doc = frame.contentDocument; } catch (err) { doc = null; }
        if (!doc) return resolve('ok');

        const deadline = performance.now() + 14000;
        const warmThumbs = (grid) => {
            const imgs = [...grid.querySelectorAll('img')].slice(0, GALLERY_WARM_COUNT);
            if (!imgs.length) return resolve('0/0');
            let done = 0;
            report(0.15, `0/${imgs.length}`);
            const settled = () => {
                done += 1;
                report(0.15 + 0.85 * (done / imgs.length), `${done}/${imgs.length}`);
                if (done >= imgs.length) {
                    if (typeof window.__fitGallery === 'function') window.__fitGallery();
                    resolve(`${imgs.length}/${imgs.length}`);
                }
            };
            imgs.forEach((img) => {
                img.loading = 'eager';
                const pendingUrl = img.getAttribute('data-src');
                if (pendingUrl) {
                    img.removeAttribute('data-src');
                    img.src = pendingUrl;
                }
                if (img.complete && img.getAttribute('src')) {
                    img.classList.add('loaded');
                    settled();
                    return;
                }
                let finished = false;
                const finish = () => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timer);
                    img.classList.add('loaded');
                    settled();
                };
                const timer = setTimeout(finish, 15000);
                img.addEventListener('load', finish, { once: true });
                img.addEventListener('error', finish, { once: true });
            });
        };

        const waitForGrid = () => {
            const grid = doc.getElementById('gallery-grid');
            const isReady = doc.documentElement?.dataset.galleryReady === '1';
            const cards = grid && grid.querySelector('.art-card');
            if (isReady) {
                return cards ? warmThumbs(grid) : resolve('0/0');
            }
            if (cards) return warmThumbs(grid);
            if (performance.now() < deadline) setTimeout(waitForGrid, 80);
            else resolve('timeout');
        };
        waitForGrid();
    });

    const frameLoaded = (frame) => {
        try {
            const win = frame.contentWindow;
            if (!win || win.location.href === 'about:blank') return false;
            return frame.contentDocument?.readyState === 'complete';
        } catch (err) {
            return false;
        }
    };

    addTask('gallery', 0.15, (report, warn) => new Promise((resolve) => {
        if (!galleryFrame) return resolve('ok');
        let started = false;
        let frameTimer = 0;
        const startWarm = () => {
            if (started) return;
            started = true;
            clearTimeout(frameTimer);
            warmGallery(galleryFrame, report).then((res) => {
                if (res === 'timeout') warn('timeout');
                resolve(res);
            });
        };

        if (frameLoaded(galleryFrame)) return startWarm();

        const wasLazy = galleryFrame.getAttribute('loading') === 'lazy';
        galleryFrame.setAttribute('loading', 'eager');
        galleryFrame.addEventListener('load', startWarm, { once: true });
        if (wasLazy) {
            const src = galleryFrame.getAttribute('src');
            if (src) galleryFrame.src = src;
        }
        if (frameLoaded(galleryFrame)) return startWarm();
        frameTimer = setTimeout(() => {
            if (!started) {
                warn('timeout');
                resolve('timeout');
            }
        }, 15000);
        report(0.1, '…');
    }));

    /* Background strip wall: tracks unique image URLs once Supabase responds. */
    addTask('backdrop', 0.08, (report) => new Promise((resolve) => {
        const bg = window.__cobbyBgLoad;
        if (!bg || !bg.promise) return resolve('ok');
        const off = bg.onProgress((done, total) => {
            if (total > 0) report(done / total, `${done}/${total}`);
        });
        bg.promise.then(() => {
            off();
            resolve(bg.total > 0 ? `${bg.total}/${bg.total}` : 'ok');
        }).catch(() => {
            off();
            resolve('ok');
        });
    }));

    /* All three 3D models: the two active <model-viewer> scenes plus Cobbie's
       variant B (.glb) warmed into browser cache via streaming fetch. Wait for
       the <model-viewer> custom element definition first so we never write an
       own `.loading` property before upgrade. */
    addTask('models', 0.35, (report, warn) => new Promise((resolve) => {
        const viewers = [...document.querySelectorAll('model-viewer[src]')];
        const kemoUrl = window.__cobbyMedia?.cobbieKemoModel3d || '';
        const total = viewers.length + (kemoUrl ? 1 : 0);
        if (!total) return resolve('ok');

        const parts = Array(total).fill(0);
        const settled = Array(total).fill(false);
        let doneCount = 0;
        let poll = 0;
        let resolved = false;

        const publish = () => {
            if (resolved) return;
            const avg = parts.reduce((a, b) => a + b, 0) / total;
            report(avg, `${doneCount}/${total} · ${Math.round(avg * 100)}%`);
        };
        const finishAll = (timedOut) => {
            if (resolved) return;
            resolved = true;
            if (poll) clearInterval(poll);
            poll = 0;
            if (timedOut) {
                warn(`${doneCount}/${total}`);
                resolve(`${doneCount}/${total}`);
            } else {
                resolve(`${total}/${total}`);
            }
        };
        const markOne = (i) => {
            if (settled[i]) return;
            settled[i] = true;
            parts[i] = 1;
            doneCount += 1;
            publish();
            if (doneCount >= total) finishAll(false);
        };

        publish();

        // Preload variant B model into HTTP cache with streaming progress.
        if (kemoUrl) {
            const idx = viewers.length;
            fetch(kemoUrl).then(async (res) => {
                if (!res.ok || !res.body) { markOne(idx); return; }
                const len = Number(res.headers.get('content-length') || 0);
                const reader = res.body.getReader();
                let loaded = 0;
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    loaded += value.byteLength;
                    if (len > 0) {
                        parts[idx] = Math.max(parts[idx], Math.min(0.99, loaded / len));
                        publish();
                    }
                }
                markOne(idx);
            }).catch(() => markOne(idx));
        }

        if (viewers.length) {
            viewers.forEach((viewer) => viewer.setAttribute('loading', 'eager'));

            const wireViewers = () => {
                viewers.forEach((viewer, i) => {
                    if (viewer.loaded) { markOne(i); return; }
                    try { viewer.loading = 'eager'; } catch (err) { /* ignore */ }
                    viewer.addEventListener('progress', (e) => {
                        const p = e.detail?.totalProgress;
                        if (typeof p !== 'number') return;
                        parts[i] = Math.max(parts[i], Math.min(0.99, p));
                        publish();
                    });
                    viewer.addEventListener('load', () => markOne(i), { once: true });
                    viewer.addEventListener('error', () => markOne(i), { once: true });
                });

                const deadline = performance.now() + 45000;
                poll = setInterval(() => {
                    viewers.forEach((viewer, i) => { if (viewer.loaded) markOne(i); });
                    if (performance.now() > deadline) finishAll(true);
                }, 150);
            };

            if (customElements.get('model-viewer')) {
                wireViewers();
            } else {
                let wired = false;
                const defTimer = setTimeout(() => {
                    if (!wired) { wired = true; finishAll(true); }
                }, 20000);
                customElements.whenDefined('model-viewer').then(() => {
                    clearTimeout(defTimer);
                    if (!wired) { wired = true; wireViewers(); }
                }).catch(() => {
                    clearTimeout(defTimer);
                    if (!wired) { wired = true; finishAll(true); }
                });
            }
        }
    }));

    const totalWeight = tasks.reduce((sum, t) => sum + t.weight, 0) || 1;
    const progress = () => tasks.reduce((sum, t) => sum + t.weight * t.p, 0) / totalWeight;

    let ready = false;
    let isMarkedReady = false;
    Promise.all(tasks.map((t) => t.done)).then(() => { ready = true; });

    // Paint the readout: the lit wordmark is clipped to the same figure as the
    // percentage, so the wordmark is the progress bar.
    const paint = (p) => {
        const clamped = Math.max(0, Math.min(1, p));
        if (litEl) litEl.style.clipPath = `inset(0 ${((1 - clamped) * 100).toFixed(1)}% 0 0)`;
        if (pctEl) pctEl.textContent = `${Math.round(clamped * 100)}%`;
    };

    const unlockEnter = (fromTimeout) => {
        if (entered) return;
        armed = true;
        setEnterEnabled(true);
        loader.classList.add('is-unlocked');
        if (fromTimeout && !isMarkedReady) {
            loader.classList.add('is-timeout-unlock');
            setLoaderMessage('taking a while — click to enter', 'tải hơi lâu — bấm để vào');
        }
    };

    const markReady = () => {
        if (entered || isMarkedReady) return;
        isMarkedReady = true;
        ready = true;
        if (watchdog) { clearInterval(watchdog); watchdog = 0; }
        paint(1);
        setLoaderMessage('ready', 'sẵn sàng');
        loader.classList.remove('is-timeout-unlock');
        loader.classList.add('is-ready');
        loader.setAttribute('aria-busy', 'false');
        unlockEnter(false);
    };

    // If loading takes longer than 8 seconds, unlock the enter button so the
    // visitor can proceed while remaining assets continue loading in the background.
    setTimeout(() => {
        if (!entered && !isMarkedReady) unlockEnter(true);
    }, ENTRY_UNLOCK_TIME);

    let shown = 0;
    let watchdog = 0;
    let lastStep = performance.now();
    const step = (now) => {
        if (entered || isMarkedReady) return;

        // Ease toward the real figure so the fill glides instead of jumping
        // in asset-sized steps.
        const dt = Math.max(0, Math.min(1000, now - lastStep));
        lastStep = now;
        const target = ready ? 1 : progress();
        const rate = ready ? 12 : 4;
        shown += (target - shown) * (1 - Math.exp(-dt * rate / 1000));

        if (ready && shown > 0.995) {
            markReady();
            return;
        }

        paint(shown);
    };
    let lastFrame = 0;
    const frame = (now) => {
        lastFrame = now;
        step(now);
        if (!entered && !isMarkedReady) requestAnimationFrame(frame);
    };
    paint(0);
    requestAnimationFrame(frame);

    // rAF pauses when the pane is occluded or the page is a background tab,
    // which would strand the readout a few points short of ready. The timer is
    // the guarantee; the frame loop is the animation. It steps only when no
    // frame has landed recently, so the two never double up.
    watchdog = setInterval(() => {
        if (entered || isMarkedReady) return;
        const now = performance.now();
        if (now - lastFrame > 250) step(now);
    }, 250);
});

