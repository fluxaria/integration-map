// react-hook-form's FieldErrors type for an array of objects is hard to
// index generically; the editors only need "message per field", so they
// receive this flattened view and the caller casts once.
export type RowErrors<T> = { [K in keyof T]?: { message?: string } };
export type RowErrorsList<T> = (RowErrors<T> | undefined)[] | undefined;

export function rowHasError<T>(errors: RowErrors<T> | undefined): boolean {
  return !!errors && Object.keys(errors).length > 0;
}

export function countRowsWithErrors<T>(errors: RowErrorsList<T>): number {
  if (!errors) return 0;
  return errors.filter((row) => rowHasError(row)).length;
}
