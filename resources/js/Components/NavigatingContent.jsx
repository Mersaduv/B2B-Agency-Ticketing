import PageSkeleton from '@/Components/PageSkeleton';
import useInertiaNavigating from '@/Hooks/useInertiaNavigating';

/**
 * Keeps the current page mounted and overlays a skeleton during full navigations.
 * Unmounting children caused stutter and stuck loading states.
 */
export default function NavigatingContent({
    children,
    variant = 'list',
    className = '',
}) {
    const navigating = useInertiaNavigating();

    return (
        <div className={`relative ${className}`}>
            <div
                className={
                    navigating
                        ? 'pointer-events-none select-none opacity-40 transition-opacity duration-150'
                        : 'transition-opacity duration-150'
                }
                aria-hidden={navigating ? 'true' : undefined}
            >
                {children}
            </div>

            {navigating && (
                <div
                    className="absolute inset-0 z-10 min-h-[24rem] overflow-hidden rounded-xl bg-slate-50/90"
                    aria-busy="true"
                    aria-live="polite"
                >
                    <div className="p-1">
                        <PageSkeleton variant={variant} />
                    </div>
                </div>
            )}
        </div>
    );
}
