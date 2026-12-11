/** Round to whole cents to avoid floating point drift (e.g. 0.1 + 0.2). */
export const roundMoney = (value: number) => Math.round(value * 100) / 100;
