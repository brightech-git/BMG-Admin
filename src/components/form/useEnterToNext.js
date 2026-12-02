// Enter moves to the next field, Shift+Enter to the previous one, like Tab.
//
//   const enterNav = useEnterToNext();
//   <form onSubmit={...} onKeyDown={enterNav}> ... </form>
//
// Stops on: inputs, selects, text areas (Enter still makes a new line there, Ctrl+Enter moves on),
// anything marked data-enter-stop (switches, image pickers) and the submit button.
// The submit button is the last stop, so Enter on the last field focuses it and Enter again saves.
// A control can keep Enter for itself by setting e.nativeEvent.enterHandled = true (a list that is open).
import { useCallback } from 'react';

const STOPS = 'input:not([type=hidden]):not([type=file]), select, textarea, [data-enter-stop], button[type=submit]';

const isVisible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);

export const getEnterStops = (root) => {
    // A submit button outside the form (e.g. in a drawer footer) linked with form="id" is the last stop.
    const outside = root.id ? Array.from(document.querySelectorAll(`button[type=submit][form="${root.id}"]`)).filter((b) => !root.contains(b)) : [];
    return [...root.querySelectorAll(STOPS), ...outside].filter(
        (el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !el.closest('[data-enter-skip]') && el.tabIndex !== -1 && isVisible(el)
    );
};

export const focusField = (el) => {
    if (!el) return;
    el.focus();
    if (el.tagName === 'INPUT' && typeof el.select === 'function' && /^(text|search|tel|url|email|number|password|)$/.test(el.type || '')) {
        try {
            el.select();
        } catch {
            /* number inputs in some browsers */
        }
    }
};

export const useEnterToNext = () =>
    useCallback((e) => {
        if (e.key !== 'Enter' || e.altKey || e.metaKey || e.nativeEvent.isComposing || e.nativeEvent.enterHandled) return;
        const t = e.target;
        const form = e.currentTarget;
        if (!(t instanceof HTMLElement)) return;
        // Let the submit button submit, and other buttons click.
        if (t.tagName === 'BUTTON' && !t.hasAttribute('data-enter-stop')) return;
        // Text areas keep Enter for new lines; Ctrl+Enter moves on.
        if (t.tagName === 'TEXTAREA' && !e.ctrlKey) return;

        const current = t.closest(STOPS) || t;
        if (!getEnterStops(form).includes(current)) return;
        e.preventDefault();
        const back = e.shiftKey;
        // Wait one tick so fields that appear because of this Enter (a pick in a list) are counted.
        setTimeout(() => {
            const stops = getEnterStops(form);
            const i = stops.indexOf(current);
            if (i === -1) return;
            const next = stops[back ? i - 1 : i + 1];
            if (next) focusField(next);
        }, 0);
    }, []);

export default useEnterToNext;
