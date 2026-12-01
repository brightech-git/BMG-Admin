/** Runs `fn` only after `wait` ms without a new call. The returned function has .cancel(). */
export const debounce = (fn, wait = 300) => {
    let t;
    const d = (...args) => {
        clearTimeout(t);
        t = setTimeout(() => fn(...args), wait);
    };
    d.cancel = () => clearTimeout(t);
    return d;
};
export default debounce;
