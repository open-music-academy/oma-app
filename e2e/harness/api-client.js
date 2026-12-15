import { promises as fs } from 'node:fs';
import { resetLoginRateLimit } from './reset.js';
import { APP_URL, SESSION_COOKIE_NAME } from './config.js';

// Minimal HTTP client for the app's JSON API with a session cookie, used for seeding test data
// and for creating the logged-in browser states of the fixture users.
export class ApiClient {
  constructor(baseUrl = APP_URL) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
  }

  async request(method, path, { json, body, headers = {}, expectedStatus } = {}) {
    // Like the app's own API client: without this header, errors come back as HTML pages.
    const finalHeaders = { accept: 'application/json', ...headers };
    if (this.cookies.size) {
      finalHeaders.cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    }

    let finalBody = body;
    if (typeof json !== 'undefined') {
      finalHeaders['content-type'] = 'application/json';
      finalBody = JSON.stringify(json);
    }

    const res = await fetch(new URL(path, this.baseUrl), {
      method,
      headers: finalHeaders,
      body: finalBody,
      redirect: 'manual'
    });

    for (const setCookie of res.headers.getSetCookie()) {
      const [nameValue] = setCookie.split(';');
      const separatorIndex = nameValue.indexOf('=');
      this.cookies.set(nameValue.slice(0, separatorIndex).trim(), nameValue.slice(separatorIndex + 1).trim());
    }

    const text = await res.text();
    let data = text;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      // not JSON
    }

    const isExpected = expectedStatus ? [].concat(expectedStatus).includes(res.status) : res.ok;
    if (!isExpected) {
      throw new Error(`${method} ${path} returned ${res.status}: ${text.slice(0, 500)}`);
    }

    return data;
  }

  get(path, options) {
    return this.request('GET', path, options);
  }

  post(path, json, options = {}) {
    return this.request('POST', path, { ...options, json });
  }

  patch(path, json, options = {}) {
    return this.request('PATCH', path, { ...options, json });
  }

  put(path, json, options = {}) {
    return this.request('PUT', path, { ...options, json });
  }

  delete(path, json, options = {}) {
    return this.request('DELETE', path, { ...options, json });
  }

  async login({ email, password }) {
    await resetLoginRateLimit();
    const data = await this.post(
      '/api/v1/users/login',
      { email, password, connectExternalAccount: false },
      { expectedStatus: [200, 201] }
    );
    if (!data?.user) {
      throw new Error(`Login failed for ${email}`);
    }
    this.user = data.user;
    return data.user;
  }

  // Playwright storage state with the session of this client, for browser contexts.
  getStorageState() {
    const sessionId = this.cookies.get(SESSION_COOKIE_NAME);
    if (!sessionId) {
      throw new Error('No session cookie; log in first');
    }
    return {
      cookies: [
        {
          name: SESSION_COOKIE_NAME,
          value: sessionId,
          domain: 'localhost',
          path: '/',
          expires: -1,
          httpOnly: true,
          secure: false,
          sameSite: 'Lax'
        }
      ],
      origins: []
    };
  }

  async saveStorageState(file) {
    await fs.writeFile(file, JSON.stringify(this.getStorageState(), null, 2));
  }
}
