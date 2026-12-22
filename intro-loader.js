/* FRACTURE V6 — reusable first-visit gate and manual replay. */
(function () {
    'use strict';

    var KEY = 'liaomotion:portfolio-intro:seen';
    var STARTUP_TIMEOUT = 4500;
    var PLAYBACK_TIMEOUT = 4700;
    var EXIT_MS = 260;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var root = document.documentElement;
    var overlay = null, host = null, frame = null, skip = null, play = null;
    var active = false, ending = false, started = false, replaying = false;
    var savedScroll = null;
    var startupTimer, playbackTimer, exitTimer, hardTimer;
    var resolveReady;
    var ready = new Promise(function (resolve) { resolveReady = resolve; });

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

    // Existing script.js uses these exact signals; the initial promise is never reset.
    window.portfolioIntro = {
        ready: ready,
        get active() { return active; },
        replay: beginReplay
    };

    // Run before the stylesheet so the first-visit animations remain paused.
    if ((mq && mq.matches) || wasSeen()) {
        resolveReady();
    } else {
        active = true;
        root.classList.add('portfolio-intro-pending');
        hardTimer = setTimeout(release, 10000);
    }

    function clearTimers() {
        clearTimeout(startupTimer);
        clearTimeout(playbackTimer);
        clearTimeout(exitTimer);
        clearTimeout(hardTimer);
    }

    function release() {
        if (!active) return;
        var wasReplay = replaying;
        var restoreScroll = savedScroll;
        var returnFocus = overlay && overlay.contains(document.activeElement);
        clearTimers();
        window.removeEventListener('message', onMessage);
        document.removeEventListener('keydown', onKey);
        // The overlay stays in the DOM for future replays; only its iframe is discarded.
        var finishedFrame = frame;
        frame = null;
        if (finishedFrame) finishedFrame.remove();
        root.classList.remove('portfolio-intro-pending');
        if (overlay) overlay.classList.remove('is-leaving');
        active = false;
        ending = false;
        started = false;
        replaying = false;
        savedScroll = null;
        resolveReady();

        // Manual replay preserves the current page/filter and scroll coordinates.
        // Restore only if the intro's overflow lock changed the actual scroll.
        if (wasReplay && restoreScroll &&
            (window.scrollX !== restoreScroll.x || window.scrollY !== restoreScroll.y)) {
            window.scrollTo(restoreScroll.x, restoreScroll.y);
        }
        if (wasReplay && play && !(mq && mq.matches)) {
            play.focus({ preventScroll: true });
        } else if (returnFocus) {
            var nav = document.getElementById('navToggle');
            if (nav) nav.focus({ preventScroll: true });
        }
        // Existing site helpers, not a rebuild/reinitialization of the grid.
        if (wasReplay && !document.hidden && !document.querySelector('.overlay-view.active') &&
            typeof window.resumeRowAnimations === 'function') {
            window.resumeRowAnimations();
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
        // Retain the original reduced-motion exemption on every playback.
        if (event.matches && active) {
            if (ending) release();
            else finish(false, true);
        }
    }

    function onMessage(event) {
        // Reject messages from old/replaced iframes and unrelated origins.
        if (!frame || event.source !== frame.contentWindow || event.origin !== window.location.origin) return;
        if (!active || ending || !event.data || typeof event.data !== 'object') return;
        if (event.data.type === 'liao-fracture-ready' && !started) {
            started = true;
            clearTimeout(startupTimer);
            playbackTimer = setTimeout(function () { finish(false, true); }, PLAYBACK_TIMEOUT);
        } else if (event.data.type === 'liao-fracture-complete' && started) {
            finish(true, false);
        }
    }

    function launchFrame() {
        if (!active || ending) return;
        if (!overlay || !host || !skip) {
            finish(false, true);
            return;
        }
        overlay.classList.remove('is-leaving');
        if (mq && mq.matches) {
            finish(false, true);
            return;
        }
        window.addEventListener('message', onMessage);
        document.addEventListener('keydown', onKey);

        var currentFrame = document.createElement('iframe');
        frame = currentFrame;
        frame.id = 'portfolio-intro-frame';
        frame.title = 'Andrew Liao animated logo';
        frame.tabIndex = -1;
        frame.setAttribute('aria-hidden', 'true');
        frame.setAttribute('loading', 'eager');
        frame.setAttribute('referrerpolicy', 'same-origin');
        frame.addEventListener('error', function () {
            if (frame === currentFrame) finish(false, true);
        });
        frame.addEventListener('load', function () {
            if (frame !== currentFrame || !active || ending) return;
            try {
                // Missing or incorrect asset can emit load rather than error.
                if (currentFrame.contentDocument &&
                    !currentFrame.contentDocument.getElementById('fracture-stage')) {
                    finish(false, true);
                }
            } catch (_) {}
        });
        frame.src = 'fracture-intro.html';
        startupTimer = setTimeout(function () { finish(false, true); }, STARTUP_TIMEOUT);
        host.appendChild(frame);
        if (replaying) {
            skip.focus({ preventScroll: true });
        }
    }

    function beginReplay() {
        // Ignore double-clicks and requests before the controls initialize.
        if (active || !overlay || !host || !skip || (mq && mq.matches)) return;
        replaying = true;
        savedScroll = { x: window.scrollX, y: window.scrollY };
        active = true;
        ending = false;
        started = false;
        root.classList.add('portfolio-intro-pending');
        // Pause existing background JS row loops, not their position/state.
        if (typeof window.stopRowAnimations === 'function') window.stopRowAnimations();
        hardTimer = setTimeout(release, 10000);
        launchFrame();
    }

    function mount() {
        overlay = document.getElementById('portfolio-intro');
        host = document.getElementById('portfolio-intro-stage');
        skip = document.getElementById('portfolio-intro-skip');
        play = document.getElementById('portfolio-intro-play');

        // Bind once, including on repeat visits where no automatic intro played.
        if (overlay && host && skip && play) {
            play.addEventListener('click', beginReplay);
            root.classList.add('portfolio-intro-controls-ready');
        }
        if (skip) skip.addEventListener('click', function () { finish(true, false); });
        if (mq) {
            if (mq.addEventListener) mq.addEventListener('change', onMotionChange);
            else if (mq.addListener) mq.addListener(onMotionChange);
        }
        if (active) launchFrame();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', mount, { once: true });
    } else {
        mount();
    }
}());
