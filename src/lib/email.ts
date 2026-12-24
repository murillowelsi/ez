/** Has the shape of an email address: something@domain.ending, without spaces */
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(value.trim());
