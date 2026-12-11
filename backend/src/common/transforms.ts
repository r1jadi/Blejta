import type { TransformFnParams } from 'class-transformer';

export const normalizeEmail = ({ value }: TransformFnParams) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export const trim = ({ value }: TransformFnParams) => (typeof value === 'string' ? value.trim() : value);
