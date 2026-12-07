export interface ApiMeta {
  page?: number | undefined;
  limit?: number | undefined;
  total?: number | undefined;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: ApiMeta | undefined;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

