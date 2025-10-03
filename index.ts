#!/usr/bin/env bun

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { parse as parseYAML } from "yaml";
import { readFile } from "fs/promises";
import { resolve } from "path";

interface OpenAPISpec {
  openapi?: string;
  swagger?: string;
  info?: {
    title?: string;
    version?: string;
    description?: string;
  };
  servers?: Array<{
    url: string;
    description?: string;
  }>;
  paths?: Record<string, Record<string, any>>;
  components?: {
    schemas?: Record<string, any>;
    responses?: Record<string, any>;
    parameters?: Record<string, any>;
    requestBodies?: Record<string, any>;
    securitySchemes?: Record<string, any>;
  };
}

// Get OpenAPI spec path or URL from environment variables
const OPENAPI_SPEC_PATH = process.env.OPENAPI_SPEC_PATH;
const OPENAPI_SPEC_URL = process.env.OPENAPI_SPEC_URL;

let cachedSpec: OpenAPISpec | null = null;

async function loadOpenAPISpec(): Promise<OpenAPISpec> {
  if (cachedSpec) {
    return cachedSpec;
  }

  // Check that at least one is set
  if (!OPENAPI_SPEC_PATH && !OPENAPI_SPEC_URL) {
    throw new Error(
      "Either OPENAPI_SPEC_PATH or OPENAPI_SPEC_URL environment variable must be set. " +
      "Set OPENAPI_SPEC_PATH for a local file or OPENAPI_SPEC_URL for an HTTP/HTTPS URL."
    );
  }

  // Ensure only one is set
  if (OPENAPI_SPEC_PATH && OPENAPI_SPEC_URL) {
    throw new Error(
      "Both OPENAPI_SPEC_PATH and OPENAPI_SPEC_URL are set. Please set only one of them."
    );
  }

  let content: string;
  let pathOrUrl: string;

  if (OPENAPI_SPEC_URL) {
    // Fetch from URL
    pathOrUrl = OPENAPI_SPEC_URL;
    const response = await fetch(OPENAPI_SPEC_URL);
    if (!response.ok) {
      throw new Error(
        `Failed to fetch OpenAPI spec from ${OPENAPI_SPEC_URL}: ${response.status} ${response.statusText}`
      );
    }
    content = await response.text();
  } else {
    // Load from file
    pathOrUrl = OPENAPI_SPEC_PATH!;
    const filePath = resolve(OPENAPI_SPEC_PATH!);
    content = await readFile(filePath, "utf-8");
    pathOrUrl = filePath;
  }

  // Parse based on file extension or URL path
  if (pathOrUrl.endsWith(".yaml") || pathOrUrl.endsWith(".yml")) {
    cachedSpec = parseYAML(content) as OpenAPISpec;
  } else if (pathOrUrl.endsWith(".json")) {
    cachedSpec = JSON.parse(content) as OpenAPISpec;
  } else {
    // Try to parse as JSON first, then YAML
    try {
      cachedSpec = JSON.parse(content) as OpenAPISpec;
    } catch {
      cachedSpec = parseYAML(content) as OpenAPISpec;
    }
  }

  return cachedSpec;
}

function listRoutes(spec: OpenAPISpec): Array<{
  path: string;
  methods: string[];
  summary?: string;
}> {
  if (!spec.paths) {
    return [];
  }

  return Object.entries(spec.paths).map(([path, methods]) => {
    const availableMethods = Object.keys(methods).filter(
      (m) => !["parameters", "summary", "description", "$ref"].includes(m)
    );

    const firstMethodKey = availableMethods[0];
    const firstMethod = firstMethodKey ? methods[firstMethodKey] : undefined;
    const summary = firstMethod?.summary || methods.summary;

    return {
      path,
      methods: availableMethods.map((m) => m.toUpperCase()),
      summary,
    };
  });
}

function getRouteDetails(
  spec: OpenAPISpec,
  pathPattern: string,
  method?: string
): any {
  if (!spec.paths || !spec.paths[pathPattern]) {
    return null;
  }

  const pathItem = spec.paths[pathPattern];

  if (method) {
    const methodLower = method.toLowerCase();
    if (!pathItem[methodLower]) {
      return null;
    }

    return {
      path: pathPattern,
      method: method.toUpperCase(),
      operation: pathItem[methodLower],
      pathParameters: pathItem.parameters,
    };
  }

  // Return all methods for this path
  const methods = Object.keys(pathItem).filter(
    (m) => !["parameters", "summary", "description", "$ref"].includes(m)
  );

  return {
    path: pathPattern,
    pathParameters: pathItem.parameters,
    operations: methods.reduce((acc, m) => {
      acc[m.toUpperCase()] = pathItem[m];
      return acc;
    }, {} as Record<string, any>),
  };
}

function getAPIInfo(spec: OpenAPISpec): any {
  return {
    version: spec.openapi || spec.swagger,
    info: spec.info,
    servers: spec.servers,
    pathCount: spec.paths ? Object.keys(spec.paths).length : 0,
    hasComponents: !!spec.components,
  };
}

function searchRoutes(
  spec: OpenAPISpec,
  query: string
): Array<{ path: string; methods: string[]; summary?: string; tags?: string[] }> {
  if (!spec.paths) {
    return [];
  }

  const lowerQuery = query.toLowerCase();
  const results: Array<{
    path: string;
    methods: string[];
    summary?: string;
    tags?: string[];
  }> = [];

  for (const [path, methods] of Object.entries(spec.paths)) {
    const availableMethods = Object.keys(methods).filter(
      (m) => !["parameters", "summary", "description", "$ref"].includes(m)
    );

    // Search in path
    if (path.toLowerCase().includes(lowerQuery)) {
      const firstMethodKey = availableMethods[0];
      const firstMethodSummary = firstMethodKey
        ? methods[firstMethodKey]?.summary
        : undefined;

      results.push({
        path,
        methods: availableMethods.map((m) => m.toUpperCase()),
        summary: firstMethodSummary ?? methods.summary,
      });
      continue;
    }

    // Search in operation summaries, descriptions, and tags
    for (const method of availableMethods) {
      const operation = methods[method];
      const summary = operation?.summary || "";
      const description = operation?.description || "";
      const tags = operation?.tags || [];

      if (
        summary.toLowerCase().includes(lowerQuery) ||
        description.toLowerCase().includes(lowerQuery) ||
        tags.some((tag: string) => tag.toLowerCase().includes(lowerQuery))
      ) {
        results.push({
          path,
          methods: availableMethods.map((m) => m.toUpperCase()),
          summary: operation?.summary,
          tags: operation?.tags,
        });
        break;
      }
    }
  }

  return results;
}

function getComponent(
  spec: OpenAPISpec,
  componentType: string,
  componentName: string
): any {
  if (!spec.components) {
    return null;
  }

  const validTypes = [
    "schemas",
    "responses",
    "parameters",
    "requestBodies",
    "securitySchemes",
  ];
  if (!validTypes.includes(componentType)) {
    return null;
  }

  const components = spec.components[componentType as keyof typeof spec.components];
  if (!components) {
    return null;
  }

  return (components as Record<string, any>)[componentName] || null;
}

// Create MCP server
const server = new Server(
  {
    name: "openapi-discovery",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const tools: Tool[] = [
  {
    name: "list_routes",
    description:
      "List all available routes/endpoints in the OpenAPI specification. Returns path, methods, and summary for each route.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_route_details",
    description:
      "Get detailed information about a specific route, including parameters, request body, responses, and examples. Optionally filter by HTTP method.",
    inputSchema: {
      type: "object",
      properties: {
        path: {
          type: "string",
          description:
            "The exact path pattern from the OpenAPI spec (e.g., /users/{id})",
        },
        method: {
          type: "string",
          description:
            "Optional HTTP method to filter (GET, POST, PUT, DELETE, etc.)",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "get_api_info",
    description:
      "Get general information about the API including title, version, description, servers, and statistics.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_routes",
    description:
      "Search for routes by path, summary, description, or tags. Returns matching routes with their details.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query string",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "get_component",
    description:
      "Get a specific component (schema, response, parameter, requestBody, or securityScheme) from the OpenAPI spec.",
    inputSchema: {
      type: "object",
      properties: {
        type: {
          type: "string",
          enum: [
            "schemas",
            "responses",
            "parameters",
            "requestBodies",
            "securitySchemes",
          ],
          description: "Type of component to retrieve",
        },
        name: {
          type: "string",
          description: "Name of the component",
        },
      },
      required: ["type", "name"],
    },
  },
];

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    const spec = await loadOpenAPISpec();

    switch (name) {
      case "list_routes": {
        const routes = listRoutes(spec);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(routes, null, 2),
            },
          ],
        };
      }

      case "get_route_details": {
        const { path, method } = args as { path: string; method?: string };
        const details = getRouteDetails(spec, path, method);

        if (!details) {
          return {
            content: [
              {
                type: "text",
                text: `Route not found: ${method ? method + " " : ""}${path}`,
              },
            ],
            isError: true,
          };
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(details, null, 2),
            },
          ],
        };
      }

      case "get_api_info": {
        const info = getAPIInfo(spec);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(info, null, 2),
            },
          ],
        };
      }

      case "search_routes": {
        const { query } = args as { query: string };
        const results = searchRoutes(spec, query);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(results, null, 2),
            },
          ],
        };
      }

      case "get_component": {
        const { type, name: componentName } = args as {
          type: string;
          name: string;
        };
        const component = getComponent(spec, type, componentName);

        if (!component) {
          return {
            content: [
              {
                type: "text",
                text: `Component not found: ${type}/${componentName}`,
              },
            ],
            isError: true,
          };
        }

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(component, null, 2),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: `Unknown tool: ${name}`,
            },
          ],
          isError: true,
        };
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("OpenAPI Discovery MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});