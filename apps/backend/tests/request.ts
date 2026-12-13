import { IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import type { Express } from "express";

// Exercise the Express middleware stack in-process without a listening socket.
export function testClient(app: Express) {
  return async (request: Request) => {
    const url = new URL(request.url);
    const req = new IncomingMessage(new Socket());
    req.method = request.method;
    req.url = url.pathname + url.search;
    req.headers = { host: url.host, ...Object.fromEntries(request.headers) };
    if (request.body) {
      const body = Buffer.from(await request.arrayBuffer());
      req.headers["content-length"] = String(body.length);
      req.push(body);
    }
    req.push(null);
    return new Promise<Response>((resolve) => {
      const res = new ServerResponse(req);
      res.end = (chunk?: unknown) => {
        const headers = new Headers();
        for (const [name, value] of Object.entries(res.getHeaders())) {
          if (Array.isArray(value)) {
            for (const entry of value) headers.append(name, entry);
          } else if (value !== undefined) {
            headers.set(name, String(value));
          }
        }
        const body = typeof chunk === "string" || Buffer.isBuffer(chunk) ? chunk : null;
        resolve(new Response(body, { status: res.statusCode, headers }));
        return res;
      };
      app(req, res);
    });
  };
}
