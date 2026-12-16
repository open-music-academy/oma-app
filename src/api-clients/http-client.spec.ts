import { createServer } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import HttpClient from './http-client.ts';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

describe('http-client', () => {
  const sut = new HttpClient();
  let baseUrl: string;
  let server: Server;

  beforeAll(async () => {
    server = createServer(async (req, res) => {
      const chunks = [];
      for await (const chunk of req) {
        chunks.push(chunk);
      }
      const { method, headers } = req;
      const url = new URL(req.url ?? '', 'http://localhost');
      const status = Number(url.searchParams.get('status') ?? 200);
      const echo = JSON.stringify({ method, headers, query: url.search, body: Buffer.concat(chunks).toString() });
      res.writeHead(status).end(status === 204 ? '' : (url.searchParams.get('text') ?? echo));
    });
    await new Promise<void>(resolve => {
      server.listen(0, '127.0.0.1', resolve);
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await new Promise(resolve => {
      server.close(resolve);
    });
  });

  it('sends data as JSON and parses the response', async () => {
    const { data, status } = await sut.post(baseUrl, { a: 'ü' }, { responseType: 'json' });
    expect(status).toBe(200);
    expect(data).toMatchObject({ method: 'POST', body: '{"a":"ü"}' });
    expect(data.headers).toMatchObject({
      accept: 'application/json, text/plain, */*',
      'content-type': 'application/json'
    });
  });

  it('sends no body and no content type without data', async () => {
    const { data } = await sut.post(baseUrl, null, { responseType: 'json' });
    expect(data.body).toBe('');
    expect(data.headers).not.toHaveProperty('content-type');
  });

  it('adds the query parameters that have a value', async () => {
    const params = { text: undefined, from: null, page: 0, days: '', archived: false, query: 'a&b ü' };
    const { data } = await sut.get(baseUrl, { params, responseType: 'json' });
    expect(data.query).toBe('?page=0&days=&archived=false&query=a%26b+%C3%BC');
    expect((await sut.get(baseUrl, { params: { from: null } })).data.query).toBe('');
  });

  it('sends the data of a DELETE request', async () => {
    const { data } = await sut.delete(baseUrl, { data: { id: 1 } });
    expect(data).toMatchObject({ method: 'DELETE', body: '{"id":1}' });
  });

  it('sends form data with its boundary', async () => {
    const formData = new FormData();
    formData.append('file', new Blob(['content']), 'übung.txt');
    const { data } = await sut.post(baseUrl, formData, { responseType: 'json' });
    expect(data.headers['content-type']).toMatch(/^multipart\/form-data; boundary=/);
    expect(data.body).toContain('filename="übung.txt"');
  });

  it('returns an empty text for an empty response', async () => {
    expect(await sut.delete(`${baseUrl}?status=204`, { responseType: 'json' })).toEqual({ data: '', status: 204 });
  });

  it('returns the types of response that were asked for', async () => {
    const url = `${baseUrl}?text=1`;
    expect((await sut.get(url, { responseType: 'text' })).data).toBe('1');
    expect(await (await sut.get(url, { responseType: 'blob' })).data.text()).toBe('1');
    expect((await sut.get(url, { responseType: 'arraybuffer' })).data.byteLength).toBe(1);
  });

  it('throws the error object of the API, also when another type of response was asked for', async () => {
    const error = { status: 400, code: 'SOME_CODE', message: 'Not possible' };
    const url = `${baseUrl}?status=400&text=${encodeURIComponent(JSON.stringify(error))}`;
    await expect(sut.get(url, { responseType: 'json' })).rejects.toEqual(error);
    await expect(sut.get(url, { responseType: 'blob' })).rejects.toEqual(error);
  });

  it('throws an error with the status when the response is not from the API', async () => {
    const promise = sut.get(`${baseUrl}?status=502&text=<html>`, { responseType: 'json' });
    await expect(promise).rejects.toMatchObject({ message: 'Request failed with status code 502', status: 502 });
  });

  it('throws an error when there is no connection', async () => {
    await expect(sut.get('http://127.0.0.1:1')).rejects.toThrow('Network Error');
  });

  it('can be aborted', async () => {
    const abortController = new AbortController();
    const promise = sut.get(baseUrl, { signal: abortController.signal });
    abortController.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('sends cookies to other origins only when asked to', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('{}'));
    await sut.get(baseUrl);
    await sut.get(baseUrl, { withCredentials: true });
    expect(fetchSpy.mock.calls.map(([, init]) => init?.credentials)).toEqual(['same-origin', 'include']);
  });
});
