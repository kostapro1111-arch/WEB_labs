/**
 * Універсальна обгортка відповіді API.
 * TData — тип корисного навантаження (data).
 */
export interface ApiResponse<TData> {
  success: boolean;
  data: TData;
  timestamp: Date;
  meta?: Record<string, unknown>;
}

/** Фабрика успішної відповіді: виводить TData з переданих даних. */
export function createApiResponse<TData>(
  data: TData,
  meta?: Record<string, unknown>
): ApiResponse<TData> {
  return {
    success: true,
    data,
    timestamp: new Date(),
    ...(meta !== undefined && { meta }),
  };
}
