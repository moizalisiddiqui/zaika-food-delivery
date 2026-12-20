export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const idOf = (v) => String(v?._id ?? v);
