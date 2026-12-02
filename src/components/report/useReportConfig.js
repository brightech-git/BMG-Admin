// All Report Exporter settings in one state object: font sizes, header/footer lines,
// columns (show, align, render, total, order) and rows per page.
import { useCallback, useMemo, useState } from 'react';
import {
    clamp, clampPage, DEFAULT_PRINT_ROWS_PER_PAGE, DEFAULT_ROWS_PER_PAGE, getPageCount, isSummable,
    MAX_PRINT_ROWS_PER_PAGE, MAX_ROWS_PER_PAGE, MIN_PRINT_ROWS_PER_PAGE, MIN_ROWS_PER_PAGE, resolveFontSizes,
} from './reportModel';

export const createDefaultConfig = (columns, includeTotals = true, fontSizes) => ({
    fontSizes: resolveFontSizes(fontSizes),
    header: { title: true, companyDetails: true, dateTime: true },
    footer: { generatedBy: true, pageTotal: includeTotals, fullTotal: includeTotals },
    columns,
    currentPage: 1,
    rowsPerPage: DEFAULT_ROWS_PER_PAGE,
    printRowsPerPage: DEFAULT_PRINT_ROWS_PER_PAGE,
});

/** initial: optional saved choices { columns, header, footer } laid over the defaults. */
export const useReportConfig = (totalRows, initialColumns, includeTotals = true, initialFontSizes, initial) => {
    const [raw, setConfig] = useState(() => ({ ...createDefaultConfig(initialColumns, includeTotals, initialFontSizes), ...initial }));
    const pageCount = getPageCount(totalRows, raw.rowsPerPage);
    const config = useMemo(() => {
        const page = clampPage(raw.currentPage, pageCount);
        return page === raw.currentPage ? raw : { ...raw, currentPage: page };
    }, [raw, pageCount]);

    const mapColumns = (fn) => setConfig((prev) => ({ ...prev, columns: prev.columns.map(fn) }));

    const actions = {
        setFontSize: useCallback((section, size) => {
            setConfig((prev) => ({ ...prev, fontSizes: resolveFontSizes({ ...resolveFontSizes(prev.fontSizes), [section]: size }) }));
        }, []),
        resetFontSizes: useCallback(() => setConfig((prev) => ({ ...prev, fontSizes: resolveFontSizes() })), []),
        toggleHeader: useCallback((key) => setConfig((prev) => ({ ...prev, header: { ...prev.header, [key]: !prev.header[key] } })), []),
        toggleFooter: useCallback((key) => setConfig((prev) => ({ ...prev, footer: { ...prev.footer, [key]: !prev.footer[key] } })), []),
        toggleColumnVisible: useCallback((id) => mapColumns((c) => (c.id === id ? { ...c, visible: !c.visible } : c)), []),
        setColumnAlign: useCallback((id, align) => mapColumns((c) => (c.id === id ? { ...c, align } : c)), []),
        setColumnRender: useCallback(
            (id, render) => mapColumns((c) => (c.id === id ? { ...c, render, total: c.total && isSummable(render) } : c)),
            []
        ),
        toggleColumnTotal: useCallback((id) => mapColumns((c) => (c.id === id ? { ...c, total: !c.total } : c)), []),
        selectAllColumns: useCallback(() => mapColumns((c) => ({ ...c, visible: true })), []),
        clearAllColumns: useCallback(() => mapColumns((c) => ({ ...c, visible: false })), []),
        /** Moves draggedId to just before targetId (or to the end when targetId is null). */
        reorderColumns: useCallback((draggedId, targetId) => {
            setConfig((prev) => {
                const ordered = prev.columns.slice().sort((a, b) => a.order - b.order);
                const from = ordered.findIndex((c) => c.id === draggedId);
                if (from === -1) return prev;
                const [dragged] = ordered.splice(from, 1);
                let at = targetId ? ordered.findIndex((c) => c.id === targetId) : ordered.length;
                if (at === -1) at = ordered.length;
                ordered.splice(at, 0, dragged);
                return { ...prev, columns: ordered.map((c, i) => ({ ...c, order: i })) };
            });
        }, []),
        /** Moves a column one step up (-1) or down (+1); for keyboard users. */
        moveColumn: useCallback((id, step) => {
            setConfig((prev) => {
                const ordered = prev.columns.slice().sort((a, b) => a.order - b.order);
                const i = ordered.findIndex((c) => c.id === id);
                const j = i + step;
                if (i === -1 || j < 0 || j >= ordered.length) return prev;
                [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
                return { ...prev, columns: ordered.map((c, k) => ({ ...c, order: k })) };
            });
        }, []),
        setRowsPerPage: useCallback(
            (n) => setConfig((prev) => ({ ...prev, rowsPerPage: clamp(n, MIN_ROWS_PER_PAGE, MAX_ROWS_PER_PAGE), currentPage: 1 })),
            []
        ),
        setPrintRowsPerPage: useCallback(
            (n) => setConfig((prev) => ({ ...prev, printRowsPerPage: clamp(n, MIN_PRINT_ROWS_PER_PAGE, MAX_PRINT_ROWS_PER_PAGE) })),
            []
        ),
        setCurrentPage: useCallback((page) => setConfig((prev) => ({ ...prev, currentPage: page })), []),
    };

    return { config, pageCount, actions };
};

export default useReportConfig;
