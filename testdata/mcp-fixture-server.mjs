#!/usr/bin/env node

import { createInterface } from "node:readline";

function write(message) {
  process.stdout.write(`${JSON.stringify(message)}\n`);
}

function result(id, payload) {
  write({ jsonrpc: "2.0", id, result: payload });
}

function error(id, code, message) {
  write({ jsonrpc: "2.0", id, error: { code, message } });
}

const tools = [
  {
    name: "fixture.echo",
    description: "Echoes a small payload through the firewall fixture.",
    inputSchema: {
      type: "object",
      properties: {
        message: { type: "string" },
      },
      required: ["message"],
      additionalProperties: false,
    },
  },
  {
    name: "fixture.blocked",
    description: "This tool should be filtered by the firewall policy.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", (line) => {
  if (!line.trim()) return;
  const message = JSON.parse(line);
  if (message.method === "notifications/initialized") return;

  switch (message.method) {
    case "initialize":
      result(message.id, {
        protocolVersion: "2025-06-18",
        capabilities: { tools: {} },
        serverInfo: { name: "mcp-firewall-fixture", version: "0.0.0" },
      });
      break;
    case "tools/list":
      result(message.id, { tools });
      break;
    case "tools/call":
      if (message.params?.name !== "fixture.echo") {
        error(message.id, -32602, `Unknown tool: ${message.params?.name ?? ""}`);
        return;
      }
      result(message.id, {
        content: [
          {
            type: "text",
            text: String(message.params?.arguments?.message ?? ""),
          },
        ],
      });
      break;
    default:
      error(message.id, -32601, `Unknown method: ${message.method}`);
  }
});
