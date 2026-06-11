export class ApiError extends Error {
  private readonly _status: number;

  constructor(message: string, status: number = 500) {
    super(message);
    this._status = status;
  }

  get status() {
    return this._status;
  }

  public getStatus() {
    return this._status;
  }
}
