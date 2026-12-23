/**
 * DRF list endpoints return either:
 *   - a plain array:            [ {...}, {...} ]
 *   - a paginated envelope:     { count, next, previous, results: [ {...}, {...} ] }
 *
 * Depending on whether `pagination_class` is set on a given viewset, the same
 * frontend hook can receive either shape. `extractResults` normalizes both
 * into a plain array so calling code never has to branch on response shape.
 *
 * @param data - The raw `response.data` from an axios call to a DRF list endpoint.
 * @returns An array of `T`, or an empty array if the shape is unrecognized.
 */
export function extractResults<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (
    data &&
    typeof data === "object" &&
    "results" in data &&
    Array.isArray((data as { results: unknown }).results)
  ) {
    return (data as { results: T[] }).results;
  }

  return [];
}
