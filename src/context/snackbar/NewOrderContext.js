import React, { createContext, useContext, useState, useCallback, useMemo } from "react";

const NewOrderContext = createContext();
const MAX_ITEMS = 20;

export const NewOrderProvider = ({ children }) => {
    // The snackbar that pops up for a new order.
    const [notification, setNotification] = useState({
        open: false,
        message: "",
        type: "info",
        action: null,
        duration: 5000,
    });
    // History shown in the header bell (newest first, kept for this session).
    const [items, setItems] = useState([]);

    const showNewOrder = useCallback(({ message, type = "info", action = null, duration = 5000, href = null }) => {
        setNotification({ open: true, message, type, action, duration });
        setItems((prev) =>
            [{ id: `${Date.now()}-${Math.random()}`, message, type, href, time: Date.now(), read: false }, ...prev].slice(0, MAX_ITEMS)
        );
    }, []);

    const closeNotification = useCallback(() => {
        setNotification((prev) => ({ ...prev, open: false }));
    }, []);

    const markAllRead = useCallback(() => {
        setItems((prev) => (prev.some((item) => !item.read) ? prev.map((item) => ({ ...item, read: true })) : prev));
    }, []);

    const clearAll = useCallback(() => setItems([]), []);

    const value = useMemo(
        () => ({
            notification,
            showNewOrder,
            closeNotification,
            items,
            unreadCount: items.filter((item) => !item.read).length,
            markAllRead,
            clearAll,
        }),
        [notification, showNewOrder, closeNotification, items, markAllRead, clearAll]
    );

    return <NewOrderContext.Provider value={value}>{children}</NewOrderContext.Provider>;
};

// Hook for easier usage
export const useNewOrderNotifier = () => useContext(NewOrderContext);
