/* =============================================================================
   HERO MOTION — the pointer half of the hero's idle float

   The idle bobs are CSS keyframes; this file only adds the depth response to
   the cursor. It writes two unitless variables on `.persistent-hero` (--mx / --my),
   and css/style.css turns them into a small translate on each hero layer. Nearer
   layers carry a larger --par-x / --par-y, so the word, the character, the
   instruments and the social orbit all move at different depths.

   The .persistent-hero.hero-pointer class is the on/off switch for those
   transforms: it is only present while the cursor layer is actually running, so
   touch devices, reduced-motion visitors and lite/balanced tiers never keep
   composited layers alive for it.

   Only a fine pointer above the balanced tier gets this. The layer pauses when
   the hero leaves the viewport, when the tab is hidden, and when the perf
   governor drops the tier mid-visit.
   ========================================================================== */
(() => {
    'use strict';

    const hero = document.querySelector('.persistent-hero');
    if (!hero) return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const perf = window.CobbyPerf;
    const level = perf && typeof perf.level === 'number' ? perf.level : 2;

    if (!finePointer || reducedMotion || level < 2) return;

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    let running = false;
    let visible = true;

    const clamp = (v) => (v < -1 ? -1 : v > 1 ? 1 : v);

    function write() {
        hero.style.setProperty('--mx', x.toFixed(4));
        hero.style.setProperty('--my', y.toFixed(4));
    }

    function frame() {
        if (!running) return;

        x += (targetX - x) * 0.075;
        y += (targetY - y) * 0.075;

        if (Math.abs(x - targetX) < 0.0005) x = targetX;
        if (Math.abs(y - targetY) < 0.0005) y = targetY;
        if (Math.abs(x) < 0.0005) x = 0;
        if (Math.abs(y) < 0.0005) y = 0;

        write();

        /* Settled at rest. The idle float is CSS, so pause the rAF loop while
           keeping .hero-pointer active so layers don't demote/re-promote. */
        if (x === 0 && y === 0 && targetX === 0 && targetY === 0) {
            running = false;
            raf = 0;
            return;
        }

        raf = requestAnimationFrame(frame);
    }

    function start() {
        if (running || document.hidden || !visible) return;
        hero.classList.add('hero-pointer');
        running = true;
        raf = requestAnimationFrame(frame);
    }

    function stop() {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        targetX = 0;
        targetY = 0;
        x = 0;
        y = 0;
        write();
        hero.classList.remove('hero-pointer');
    }

    function onMove(e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        targetX = clamp((e.clientX / window.innerWidth) * 2 - 1);
        targetY = clamp((e.clientY / window.innerHeight) * 2 - 1);
        start();
    }

    function onLeave(e) {
        if (e && e.relatedTarget) return;
        targetX = 0;
        targetY = 0;
        start();
    }

    function bind() {
        write();
        hero.classList.add('hero-pointer');
        window.addEventListener('pointermove', onMove, { passive: true });
        document.documentElement.addEventListener('pointerleave', onLeave, { passive: true });
        window.addEventListener('blur', onLeave);

        if ('IntersectionObserver' in window) {
            new IntersectionObserver((entries) => {
                visible = entries[0].isIntersecting;
                if (visible) hero.classList.add('hero-pointer');
                else stop();
            }, { threshold: 0 }).observe(hero);
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stop();
            else if (visible) hero.classList.add('hero-pointer');
        });

        if (perf && typeof perf.onChange === 'function') {
            perf.onChange((tier, nextLevel) => {
                if (nextLevel < 2) stop();
            });
        }

        window.addEventListener('pagehide', stop);
    }

    /* Bind only after the entrance timeline settles, so pointer transforms
       never fight GSAP's inline entrance transforms or snap on completion. */
    if (window.__cobbyHeroSettled) {
        bind();
    } else {
        document.addEventListener('hero:settled', bind, { once: true });
    }
})();
