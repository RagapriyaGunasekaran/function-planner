// throw this anywhere (even inside a transaction) to send a clear message to the user
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}