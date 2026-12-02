// Each person's own key choices, saved in this browser under their user name.
// Only changes from the defaults are stored: { commands: { save: 'Ctrl+Shift+S' }, pages: { 'image-add': null } }
// (null means "no key").
import { useCallback, useEffect, useState } from 'react';

const EMPTY = { commands: {}, pages: {} };

const read = (key) => {
    try {
        const v = JSON.parse(localStorage.getItem(key) || 'null');
        return v && typeof v === 'object' ? { commands: v.commands || {}, pages: v.pages || {} } : EMPTY;
    } catch {
        return EMPTY;
    }
};

export const useShortcutStore = (userKey) => {
    const storageKey = `admin-shortcuts:${userKey || 'default'}`;
    const [overrides, setOverrides] = useState(() => read(storageKey));

    useEffect(() => setOverrides(read(storageKey)), [storageKey]);

    const save = useCallback((next) => {
        setOverrides(next);
        try {
            localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
            /* storage blocked: keep the change for this visit only */
        }
    }, [storageKey]);

    /** kind: 'commands' | 'pages'. combo null = no key; undefined = back to default. */
    const setKey = useCallback((kind, id, combo) => {
        const next = { commands: { ...overrides.commands }, pages: { ...overrides.pages } };
        if (combo === undefined) delete next[kind][id];
        else next[kind][id] = combo;
        save(next);
    }, [overrides, save]);

    /** Several changes at once (e.g. move a key from one action to another). */
    const setMany = useCallback((changes) => {
        const next = { commands: { ...overrides.commands }, pages: { ...overrides.pages } };
        changes.forEach(({ kind, id, combo }) => {
            if (combo === undefined) delete next[kind][id];
            else next[kind][id] = combo;
        });
        save(next);
    }, [overrides, save]);

    const resetAll = useCallback(() => save(EMPTY), [save]);

    return { overrides, setKey, setMany, resetAll };
};
