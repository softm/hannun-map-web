export function isTap(start,end){return !!start&&start.id===end.id&&!start.multi&&!start.moved&&end.inside&&end.time-start.time<600&&Math.hypot(end.x-start.x,end.y-start.y)<10}
export function focusAction(active,mobile=false){return active?(mobile?'collapse-menu':'leave'):null}

export function canCollapseToolbar({enabled, mode, collapsed, immersive, overlayOpen, filtersOpen, typeOpen}) {
    return enabled && mode === 'map' && !collapsed && !immersive && !overlayOpen && !filtersOpen && !typeOpen;
}

export function swipeStep(dx, dy, elapsed) {
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return null;
    return dx < 0 ? 'next' : 'previous';
}
