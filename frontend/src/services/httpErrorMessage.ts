import axios, { AxiosError } from 'axios';

type ErrorBody = {
  message?: string;
  error?: string;
};

function readBody(data: unknown): string | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const body = data as ErrorBody;
  if (typeof body.message === 'string' && body.message.trim()) {
    return body.message;
  }
  if (typeof body.error === 'string' && body.error.trim()) {
    return body.error;
  }
  return undefined;
}

export function getHttpErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const ax = error as AxiosError<unknown>;
    if (!ax.response) {
      return 'Unable to reach the server. Check your connection and try again.';
    }
    const fromBody = readBody(ax.response.data);
    if (fromBody) return fromBody;
    const status = ax.response.status;
    if (status === 400) {
      return 'Invalid request. Please check your input and try again.';
    }
    if (status === 409) {
      return 'This email may already be registered. Please use a different email.';
    }
    if (status === 413) {
      return 'The file is too large. Maximum size is 10 MB.';
    }
    if (status >= 500) {
      return 'The server encountered an error. Please try again later.';
    }
    return 'Something went wrong. Please try again.';
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unexpected error occurred. Please try again.';
}
