export class InvalidUrlError extends Error {
  constructor(
    message = "Invalid URL or unsupported scheme (only http and https).",
  ) {
    super(message);
    this.name = "InvalidUrlError";
  }
}

export class DuplicateNameError extends Error {
  constructor(message = "This name already exists.") {
    super(message);
    this.name = "DuplicateNameError";
  }
}
