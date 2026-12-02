// Permission names are the sidebar menu ids (menuConfig). These turn an id back into its menu title.
import { MENU_CONFIG } from '../../../components/layout/menuConfig';

const TITLES = (() => {
    const map = {};
    const walk = (nodes) =>
        nodes.forEach((n) => {
            if (!(n.id in map)) map[n.id] = n.title;
            if (n.children) walk(n.children);
        });
    walk(MENU_CONFIG);
    return map;
})();

/** 'order-today' -> 'Today Orders'. Unknown ids become Title Case words. */
export const titleOf = (id) => TITLES[id] || String(id || '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
