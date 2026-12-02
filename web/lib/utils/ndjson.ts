/**
 * Orovi — NDJSON stream reader.
 *
 * Consumes a `ReadableStream<Uint8Array>` (e.g. from a fetch
 * `Response.body`) and yields decoded, trimmed lines. Callers are
 * responsible for parsing each line.
 */

export interface NDJSONReaderOptions {
  signal?: AbortSignal;
}

export interface NDJSONLine {
  line: string;
  done: boolean;
}

/**
 * Read a streaming NDJSON response line-by-line.
 *
 * @param reader A `ReadableStreamDefaultReader` from `response.body.getReader()`.
 * @param onLine Called for every complete line. Returning `false` aborts reading.
 */
export async function readNDJSONStream(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  onLine: (line: string) => boolean | void,
  options: NDJSONReaderOptions = {},
): Promise<void> {
  const decoder = new TextDecoder();
  let buffer = "";
  const { signal } = options;

  while (!signal?.aborted) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const shouldContinue = onLine(trimmed);
      if (shouldContinue === false) {
        await reader.cancel();
        return;
      }
    }
  }

  // Flush any remaining line in the buffer.
  const remaining = buffer.trim();
  if (remaining) {
    onLine(remaining);
  }
}
