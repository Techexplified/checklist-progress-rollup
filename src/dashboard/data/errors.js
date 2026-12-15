export const ERROR_CODES = Object.freeze({
  NOT_IN_TRELLO: 'NOT_IN_TRELLO',
  TRELLO_TIMEOUT: 'TRELLO_TIMEOUT',
  TRELLO_UNAVAILABLE: 'TRELLO_UNAVAILABLE',
  BAD_DATA: 'BAD_DATA'
});

export class DataSourceError extends Error {
  constructor(code, message) {
    super(message || code);
    this.name = 'DataSourceError';
    this.code = code;
  }
}

export function createDataError(code, message) {
  return new DataSourceError(code, message);
}
