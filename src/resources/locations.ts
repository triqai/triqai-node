import type { HttpClient } from "../http-client.js";
import type { LocationData, LocationResponse } from "../types/index.js";

export class Locations {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get a location by ID.
   *
   * @param id - Location UUID.
   * @returns The location data (name, formatted address, coordinates, phone, rating, etc.).
   *
   * @example
   * ```ts
   * const location = await triqai.locations.get("550e8400-e29b-41d4-a716-446655440000");
   * console.log(location.formatted, location.structured.city);
   * ```
   */
  async get(id: string): Promise<LocationData> {
    const resp = await this.http.get<LocationResponse>(
      `/v1/locations/${encodeURIComponent(id)}`,
    );
    return resp.data.data.location;
  }
}
