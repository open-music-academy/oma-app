type ResponseType = 'json' | 'text' | 'blob' | 'arraybuffer';

type QueryParams = Record<string, string | number | boolean | null | undefined>;

type RequestOptions = {
  // Query parameters; null and undefined are left out
  params?: QueryParams;
  responseType?: ResponseType;
  // Sends cookies to other origins too (the CDN checks the session for room media)
  withCredentials?: boolean;
  signal?: AbortSignal;
};

type DeleteOptions = RequestOptions & { data?: unknown };

type HttpMethod = 'GET' | 'PUT' | 'POST' | 'PATCH' | 'DELETE';

type HttpResponse = {
  // biome-ignore lint/suspicious/noExplicitAny: the API clients know what the server sends
  data: any;
  status: number;
};

// The server answers errors as JSON only if the header names it
const ACCEPT_HEADER = 'application/json, text/plain, */*';

function addQueryParams(url: string, params: QueryParams = {}) {
  const definedParams = Object.entries(params).flatMap(([key, value]) =>
    value === null || typeof value === 'undefined' ? [] : [[key, String(value)]]
  );
  return definedParams.length ? `${url}?${new URLSearchParams(definedParams)}` : url;
}

function createHeadersAndBody(data: unknown) {
  const headers: Record<string, string> = { accept: ACCEPT_HEADER };

  if (data === null || typeof data === 'undefined') {
    return { headers, body: null };
  }

  // The browser itself sets the content type of form data, because it contains the boundary
  if (data instanceof FormData) {
    return { headers, body: data };
  }

  return { headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(data) };
}

function parseJsonIfPossible(text: string) {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

// What is thrown for an error response: the error object the API has sent, if there is one
function createResponseError(status: number, text: string) {
  const data = parseJsonIfPossible(text);
  return data && typeof data === 'object'
    ? data
    : Object.assign(new Error(`Request failed with status code ${status}`), { status });
}

function readResponseData(response: Response, responseType?: ResponseType) {
  switch (responseType) {
    case 'blob':
      return response.blob();
    case 'arraybuffer':
      return response.arrayBuffer();
    case 'text':
      return response.text();
    default:
      return response.text().then(parseJsonIfPossible);
  }
}

async function sendRequest(
  method: HttpMethod,
  url: string,
  data: unknown,
  { params, responseType, withCredentials, signal }: RequestOptions = {}
): Promise<HttpResponse> {
  try {
    const response = await fetch(addQueryParams(url, params), {
      method,
      ...createHeadersAndBody(data),
      credentials: withCredentials ? 'include' : 'same-origin',
      signal
    });

    if (!response.ok) {
      throw createResponseError(response.status, await response.text());
    }

    return { data: await readResponseData(response, responseType), status: response.status };
  } catch (error) {
    // fetch reports all connection problems as a TypeError
    throw error instanceof TypeError ? new Error('Network Error', { cause: error }) : error;
  }
}

class HttpClient {
  get(url: string, options?: RequestOptions) {
    return sendRequest('GET', url, null, options);
  }

  put(url: string, data?: unknown, options?: RequestOptions) {
    return sendRequest('PUT', url, data, options);
  }

  post(url: string, data?: unknown, options?: RequestOptions) {
    return sendRequest('POST', url, data, options);
  }

  patch(url: string, data?: unknown, options?: RequestOptions) {
    return sendRequest('PATCH', url, data, options);
  }

  delete(url: string, { data, ...options }: DeleteOptions = {}) {
    return sendRequest('DELETE', url, data, options);
  }

  async download(url: string, fileName?: string, withCredentials = false) {
    const { data } = await this.get(url, { responseType: 'blob', withCredentials });
    const urlObject = URL.createObjectURL(new Blob([data]));
    try {
      const link = document.createElement('a');
      link.href = urlObject;
      link.setAttribute('download', fileName || url.split('/').pop() || '');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      URL.revokeObjectURL(urlObject);
    }
  }
}

export default HttpClient;
