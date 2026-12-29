export class ServiceError extends Error {
  readonly status: number | null;
  readonly kind: "region" | "rate" | "network" | "http" | "unknown";

  constructor(
    message: string,
    kind: ServiceError["kind"],
    status: number | null = null,
  ) {
    super(message);
    this.name = "ServiceError";
    this.kind = kind;
    this.status = status;
  }
}

export function friendlyError(error: unknown): string {
  if (error instanceof ServiceError) return error.message;
  if (error instanceof Error) {
    if (/451|region/i.test(error.message)) {
      return "AnomaPay is not available in this region. Preview still works on this device.";
    }
    if (/429|rate/i.test(error.message)) {
      return "AnomaPay is busy right now. Wait a moment and try again.";
    }
    if (/Failed to fetch|NetworkError|network/i.test(error.message)) {
      return "Could not reach AnomaPay. Check your connection and try again.";
    }
    return error.message;
  }
  return "Something went wrong. Try again.";
}

export function classifyHttp(status: number, body: string): ServiceError {
  if (status === 451) {
    return new ServiceError(
      "AnomaPay is not available in this region. Preview still works on this device.",
      "region",
      451,
    );
  }
  if (status === 429) {
    return new ServiceError(
      "AnomaPay is busy right now. Wait a moment and try again.",
      "rate",
      429,
    );
  }
  const snippet = body.replace(/\s+/g, " ").slice(0, 180);
  return new ServiceError(
    snippet ? `AnomaPay returned ${status}: ${snippet}` : `AnomaPay returned ${status}.`,
    "http",
    status,
  );
}
