import { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';

function shouldTrackVisit(visit) {
    if (!visit) return false;
    // Prefetch must never drive UI — sidebar hover fires start/finish.
    if (visit.prefetch) return false;
    // Partial reloads keep their own page-level skeletons.
    if (Array.isArray(visit.only) && visit.only.length > 0) return false;
    return true;
}

/**
 * True while a full Inertia page navigation is in flight.
 * Uses a pending counter so overlapping visits cannot leave UI stuck.
 */
export default function useInertiaNavigating({ showDelayMs = 120, maxMs = 12000 } = {}) {
    const [navigating, setNavigating] = useState(false);
    const pendingRef = useRef(0);
    const showTimerRef = useRef(null);
    const maxTimerRef = useRef(null);

    useEffect(() => {
        const clearTimers = () => {
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }
            if (maxTimerRef.current) {
                clearTimeout(maxTimerRef.current);
                maxTimerRef.current = null;
            }
        };

        const hide = () => {
            clearTimers();
            setNavigating(false);
        };

        const show = () => {
            setNavigating(true);
            if (maxTimerRef.current) clearTimeout(maxTimerRef.current);
            maxTimerRef.current = setTimeout(() => {
                pendingRef.current = 0;
                hide();
            }, maxMs);
        };

        const onStart = (event) => {
            const visit = event?.detail?.visit;
            if (!shouldTrackVisit(visit)) return;

            pendingRef.current += 1;
            if (pendingRef.current !== 1) return;

            // Skip flash on instant/cached navigations.
            if (showDelayMs > 0) {
                showTimerRef.current = setTimeout(show, showDelayMs);
            } else {
                show();
            }
        };

        const onFinish = (event) => {
            const visit = event?.detail?.visit;
            if (!shouldTrackVisit(visit)) return;

            pendingRef.current = Math.max(0, pendingRef.current - 1);
            if (pendingRef.current > 0) return;

            // Cancel pending show if visit finished before delay.
            if (showTimerRef.current) {
                clearTimeout(showTimerRef.current);
                showTimerRef.current = null;
            }
            hide();
        };

        const offStart = router.on('start', onStart);
        // finish also runs on cancel/interrupt — do not also listen to cancel.
        const offFinish = router.on('finish', onFinish);

        return () => {
            offStart();
            offFinish();
            clearTimers();
            pendingRef.current = 0;
        };
    }, [showDelayMs, maxMs]);

    return navigating;
}
