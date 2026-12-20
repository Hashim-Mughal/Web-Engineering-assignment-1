// Thrown anywhere in a route; the error handler in app.js turns it into a JSON response.
export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
