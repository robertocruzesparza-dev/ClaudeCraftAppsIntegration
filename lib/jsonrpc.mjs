// Minimal JSON-RPC 2.0 over newline-delimited stdio: the MCP stdio transport.
// No dependencies, so the toolkit installs as plain files.

import { spawn } from "node:child_process";
import { EventEmitter } from "node:events";
import { VERSION } from "./version.mjs";

export const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const DEFAULT_PROTOCOL = "2025-06-18";

// Splits a byte stream into JSON messages, one per line.
export class LineReader extends EventEmitter {
  constructor(stream) {
    super();
    this.buf = "";
    stream.setEncoding("utf8");
    stream.on("data", (chunk) => {
      this.buf += chunk;
      let i;
      while ((i = this.buf.indexOf("\n")) >= 0) {
        const line = this.buf.slice(0, i).replace(/\r$/, "");
        this.buf = this.buf.slice(i + 1);
        if (!line.trim()) continue;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          this.emit("garbage", line);
          continue;
        }
        this.emit("message", msg);
      }
    });
    stream.on("end", () => this.emit("end"));
  }
}

export class RpcError extends Error {
  constructor(code, message, data) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

// An MCP client for one child server process.
export class ChildServer extends EventEmitter {
  constructor({ command, args, env, cwd, name }) {
    super();
    this.command = command;
    this.args = args;
    this.env = env;
    this.cwd = cwd;
    this.name = name;
    this.nextId = 1;
    this.pending = new Map();
    this.stderr = "";
    this.alive = false;
    this.initResult = null;
  }

  start() {
    return new Promise((resolve, reject) => {
      let settled = false;
      const fail = (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      };
      try {
        this.proc = spawn(this.command, this.args, {
          cwd: this.cwd,
          env: { ...process.env, ...this.env },
          stdio: ["pipe", "pipe", "pipe"],
          windowsHide: true,
        });
      } catch (e) {
        fail(e);
        return;
      }
      this.alive = true;
      this.proc.on("error", (e) => {
        this.alive = false;
        fail(e);
        this._failAll(new RpcError(-32000, `${this.name}: ${e.message}`));
      });
      this.proc.on("exit", (code, signal) => {
        this.alive = false;
        const why = `${this.name} server exited (${signal || `code ${code}`})${this.stderr ? `: ${this.stderr.trim().slice(-1500)}` : ""}`;
        fail(new Error(why));
        this._failAll(new RpcError(-32000, why));
        this.emit("exit", { code, signal, why });
      });
      this.proc.stderr.setEncoding("utf8");
      this.proc.stderr.on("data", (d) => {
        this.stderr = (this.stderr + d).slice(-8000);
      });
      this.proc.stdin.on("error", () => {});
      const reader = new LineReader(this.proc.stdout);
      reader.on("message", (msg) => this._onMessage(msg));
      this.request(
        "initialize",
        { protocolVersion: DEFAULT_PROTOCOL, capabilities: {}, clientInfo: { name: "craftkit", version: VERSION } },
        60000,
      )
        .then((res) => {
          this.initResult = res;
          this.notify("notifications/initialized");
          settled = true;
          resolve(res);
        })
        .catch(fail);
    });
  }

  _onMessage(msg) {
    if (msg.id !== undefined && msg.id !== null && (msg.result !== undefined || msg.error !== undefined)) {
      const p = this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      clearTimeout(p.timer);
      if (msg.error) p.reject(new RpcError(msg.error.code, msg.error.message, msg.error.data));
      else p.resolve(msg.result);
      return;
    }
    if (msg.method && msg.id !== undefined) {
      // A request from the child (roots/list, sampling, elicitation, ping). CraftKit answers ping
      // and roots/list; anything else is declined so the child does not wait forever.
      if (msg.method === "ping") return this._send({ jsonrpc: "2.0", id: msg.id, result: {} });
      if (msg.method === "roots/list") return this._send({ jsonrpc: "2.0", id: msg.id, result: { roots: [] } });
      return this._send({ jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: `craftkit does not support ${msg.method}` } });
    }
    if (msg.method) this.emit("notification", msg);
  }

  _send(obj) {
    if (!this.alive || !this.proc?.stdin.writable) return false;
    this.proc.stdin.write(JSON.stringify(obj) + "\n");
    return true;
  }

  _failAll(err) {
    for (const [, p] of this.pending) {
      clearTimeout(p.timer);
      p.reject(err);
    }
    this.pending.clear();
  }

  request(method, params, timeoutMs = 600000) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this._send({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: id, reason: "timeout" } });
        reject(new RpcError(-32001, `${this.name}: ${method} timed out after ${Math.round(timeoutMs / 1000)} s`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      if (!this._send({ jsonrpc: "2.0", id, method, params: params ?? {} })) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(new RpcError(-32000, `${this.name} server is not running`));
      }
    });
  }

  notify(method, params) {
    this._send({ jsonrpc: "2.0", method, ...(params ? { params } : {}) });
  }

  stop() {
    if (!this.proc) return;
    this.alive = false;
    try {
      this.proc.stdin.end();
    } catch {
      /* already closed */
    }
    const p = this.proc;
    setTimeout(() => {
      try {
        p.kill();
      } catch {
        /* already gone */
      }
    }, 1500).unref();
  }
}
