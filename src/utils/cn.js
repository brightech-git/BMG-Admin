/** Joins class names and skips empty values: cn('a', cond && 'b') */
export const cn = (...parts) => parts.flat().filter(Boolean).join(' ');
export default cn;
