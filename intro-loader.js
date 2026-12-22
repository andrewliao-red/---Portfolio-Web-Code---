/* FRACTURE V6 — first-visit gate for the existing portfolio. */
(function () {
    'use strict';

    var KEY = 'liaomotion:portfolio-intro:seen';
    var STARTUP_TIMEOUT = 4500; // Network/iframe fallback (not animation duration).
    var PLAYBACK_TIMEOUT = 4700;
    var EXIT_MS = 260;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var root = document.documentElement;
    var overlay = null, frame = null, skip = null;
    var active = false, ending = false, started = false;
    var startupTimer, playbackTimer, exitTimer, hardTimer;
    var resolveReady;
    var ready = new Promise(function (resolve) { resolveReady = resolve; });

    // First visit is per origin and browser. Storage restrictions must not block the site.
    function wasSeen() {
        for (var name of ['localStorage', 'sessionStorage']) {
            try { if (window[name].getItem(KEY) === '1') return true; } catch (_) {}
        }
        return false;
    }

    function rememberSeen() {
        for (var name of ['localStorage', 'sessionStorage']) {
            try { window[name].setItem(KEY, '1'); } catch (_) {}
        }
    }

    // Expose only the handoff signal needed by the existing script.
    window.portfolioIntro = {
        ready: ready,
        get active() { return active; }
    };

    // Run synchronously in <head>, before stylesheet entrance animations.
    if ((mq && mq.matches) || wasSeen()) {
        resolveReady();
        return;
    }

    active = true;
    root.classList.add('portfolio-intro-pending');

    function clearTimers() {
        clearTimeout(startupTimer);
        clearTimeout(playbackTimer);
        clearTimeout(exitTimer);
        clearTimeout(hardTimer);
    }

    function release() {
        if (!active) return;
        var returnFocus = overlay && overlay.contains(document.activeElement);
        clearTimers();
        window.removeEventListener('message', onMessage);
        document.removeEventListener('keydown', onKey);
        if (mq) {
            if (mq.removeEventListener) mq.removeEventListener('change', onMotionChange);
            else if (mq.removeListener) mq.removeListener(onMotionChange);
        }
        if (overlay) overlay.remove(); // Also stops and releases the animation iframe.
        root.classList.remove('portfolio-intro-pending');
        active = false;
        resolveReady();
        if (returnFocus) {
            var nav = document.getElementById('navToggle');
            if (nav) nav.focus({ preventScroll: true });
        }
    }

    function finish(remember, instant) {
        if (!active || ending) return;
        ending = true;
        clearTimeout(startupTimer);
        clearTimeout(playbackTimer);
        if (remember) rememberSeen();
        if (overlay && !instant) {
            overlay.classList.add('is-leaving');
            exitTimer = setTimeout(release, EXIT_MS);
        } else {
            release();
        }
    }

    function onKey(event) {
        if (event.key === 'Escape' && active) {
            event.preventDefault();
            finish(true, false);
        }
    }

    function onMotionChange(event) {
        if (event.matches) {
            if (ending) release();
            else finish(false, true);
        }
    }

    function onMessage(event) {
        // Ignore unrelated frames/messages. The animation is served from this website.
        if (!frame || event.source !== frame.contentWindow || event.origin !== window.location.origin) return;
        if (!active || ending || !event.data || typeof event.data !== 'object') return;
        if (event.data.type === 'liao-fracture-ready' && !started) {
            started = true;
            clearTimeout(startupTimer);
            playbackTimer = setTimeout(function () {
                // Never trap visitors behind a missing animation-end event.
                finish(false, true);
            }, PLAYBACK_TIMEOUT);
        } else if (event.data.type === 'liao-fracture-complete' && started) {
            finish(true, false);
        }
    }

    function mount() {
        if (!active || ending) return;
        overlay = document.getElementById('portfolio-intro');
        var host = document.getElementById('portfolio-intro-stage');
        skip = document.getElementById('portfolio-intro-skip');
        if (!overlay || !host || !skip) {
            finish(false, true);
            return;
        }

        skip.addEventListener('click', function () { finish(true, false); });
        window.addEventListener('message', onMessage);
        document.addEventListener('keydown', onKey);
        if (mq) {
            if (mq.addEventListener) mq.addEventListener('change', onMotionChange);
            else if (mq.addListener) mq.addListener(onMotionChange);
        }

        frame = document.createElement('iframe');
        frame.id = 'portfolio-intro-frame';
        frame.title = 'Andrew Liao animated logo';
        frame.tabIndex = -1;
        frame.setAttribute('aria-hidden', 'true');
        frame.setAttribute('loading', 'eager');
        frame.setAttribute('referrerpolicy', 'same-origin');
        frame.addEventListener('error', function () { finish(false, true); });
        frame.addEventListener('load', function () {
            // A missing/incorrect file can fire load instead of error.
            try {
                if (frame.contentDocument && !frame.contentDocument.getElementById('fracture-stage')) {
                    finish(false, true);
                }
            } catch (_) {}
        });
        frame.src = 'fracture-intro.html';
        startupTimer = setTimeout(function () { finish(false, true); }, STARTUP_TIMEOUT);
        host.appendChild(frame);
    }

    // Absolute failsafe, even if something prevents normal initialization.
    hardTimer = setTimeout(function () { release(); }, 10000);
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount, { once: true });
    } else {
        mount();
    }
}());
