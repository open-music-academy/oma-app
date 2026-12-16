import * as z from 'zod';
import express from 'express';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { NextFunction, Request, Response } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { validateBody, validateParams, validateQuery } from './validation-middleware.ts';

const idSchema = z.strictObject({ id: z.string().min(3) });
const querySchema = z.strictObject({ page: z.string().optional(), types: z.array(z.string()).optional() });

describe('validation-middleware', () => {
  let baseUrl: string;
  let server: Server;

  const request = async (path: string, init?: RequestInit) => {
    const response = await fetch(`${baseUrl}${path}`, init);
    return { status: response.status, body: await response.json() };
  };

  beforeAll(async () => {
    const app = express();
    app.set('query parser', 'extended');
    app.get('/params/:id', validateParams(idSchema), (req, res) => res.send(req.params));
    app.get('/query', validateQuery(querySchema), (req, res) => res.send(req.query));
    app.post('/required-body', express.json(), validateBody(idSchema), (req, res) => res.send(req.body));
    app.post('/optional-body', express.json(), validateBody(z.strictObject({})), (req, res) => res.send(req.body));
    app.use((err: { type: string; error: Error }, _req: Request, res: Response, _next: NextFunction) =>
      res.status(400).send({ type: err.type, message: err.error.message })
    );
    await new Promise<void>(resolve => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise(resolve => {
      server.close(resolve);
    });
  });

  it('passes valid params on', async () => {
    expect(await request('/params/abc')).toEqual({ status: 200, body: { id: 'abc' } });
  });

  it('rejects invalid params', async () => {
    const { status, body } = await request('/params/ab');
    expect(status).toBe(400);
    expect(body.type).toBe('params');
  });

  it('passes a valid query on without converting it', async () => {
    expect(await request('/query?page=1&types[]=a&types[]=b')).toEqual({
      status: 200,
      body: { page: '1', types: ['a', 'b'] }
    });
  });

  it('names all problems of an invalid query', async () => {
    const { status, body } = await request('/query?page[x]=1&other=2');
    expect(status).toBe(400);
    expect(body).toEqual({
      type: 'query',
      message: 'page: Invalid input: expected string, received object. Unrecognized key: "other"'
    });
  });

  it('passes a valid body on', async () => {
    const init = { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"id":"abc"}' };
    expect(await request('/required-body', init)).toEqual({ status: 200, body: { id: 'abc' } });
  });

  it('treats a missing body as an empty object', async () => {
    expect(await request('/optional-body', { method: 'POST' })).toEqual({ status: 200, body: {} });
    expect(await request('/required-body', { method: 'POST' })).toEqual({
      status: 400,
      body: { type: 'body', message: 'id: Invalid input: expected string, received undefined' }
    });
  });
});
