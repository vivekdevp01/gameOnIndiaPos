// src/utils/counterError.ts
//
// An error with a machine-readable `code`, so the desktop app can react
// (COUNTER_REVOKED -> go back to the activation screen) without parsing text.
// The shared error handler adds `code` to the JSON when it is present.
export class CounterError {
  statusCode: number;
  message: string;
  name = "CounterError";
  code: string;
  extra?: Record<string, unknown>;
  constructor(
    statusCode: number,
    code: string,
    message: string,
    extra?: Record<string, unknown>,
  ) {
    this.statusCode = statusCode;
    this.code = code;
    this.message = message;
    this.extra = extra;
  }
}
