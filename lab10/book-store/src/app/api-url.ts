// Base URL of the Books API, read at run time from /assets/env.json
// (loaded in main.ts and stored in window.env). In the Docker image,
// entrypoint.sh generates env.json from the API_URL environment variable.
// The fallback keeps unit tests (where main.ts does not run) working.
export function apiUrl(): string {
  return ((window as { [key: string]: any })['env'])?.apiUrl ?? 'http://localhost:8080/books-api/';
}
