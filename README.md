# OpenAPI Discovery MCP Server

A Model Context Protocol (MCP) server for efficient OpenAPI specification discovery. This server allows AI tools like Claude Code or GitHub Copilot to efficiently query OpenAPI specs without loading entire 10k+ line specification files.

## Features

- **List Routes**: Get a quick overview of all available API endpoints
- **Get Route Details**: Fetch detailed information about specific routes (parameters, request/response schemas, examples)
- **Search Routes**: Find endpoints by path, summary, description, or tags
- **Get API Info**: Retrieve general API metadata (title, version, servers, etc.)
- **Get Components**: Access specific schemas, responses, parameters, and other reusable components
- **Efficient Context**: Only load the specific information you need, not the entire spec file

## Installation

```bash
bun install
```

## Configuration

Set either `OPENAPI_SPEC_PATH` for local files or `OPENAPI_SPEC_URL` for remote URLs (not both):

**For local files:**
```bash
export OPENAPI_SPEC_PATH=/path/to/your/openapi.yaml
# or
export OPENAPI_SPEC_PATH=/path/to/your/openapi.json
```

**For remote URLs:**
```bash
export OPENAPI_SPEC_URL=https://api.example.com/openapi.json
# or
export OPENAPI_SPEC_URL=https://api.example.com/openapi.yaml
```

## Usage

### Running the Server

```bash
bun run index.ts
```

Or build a standalone executable:

```bash
bun run build
./openapi-discovery
```

### Using with Claude Desktop

Add to your Claude Desktop configuration (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS or `%APPDATA%\Claude\claude_desktop_config.json` on Windows):

**For local files:**
```json
{
  "mcpServers": {
    "openapi-discovery": {
      "command": "bun",
      "args": ["run", "/path/to/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_PATH": "/path/to/your/openapi.yaml"
      }
    }
  }
}
```

**For remote URLs:**
```json
{
  "mcpServers": {
    "openapi-discovery": {
      "command": "bun",
      "args": ["run", "/path/to/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_URL": "https://api.example.com/openapi.json"
      }
    }
  }
}
```

### Using with GitHub Copilot CLI (if supported)

Configure in your MCP settings to use this server as a stdio command.

## Available Tools

### 1. `list_routes`
Lists all available routes/endpoints in the OpenAPI specification.

**Returns**: Array of routes with path, methods, and summary.

### 2. `get_route_details`
Get detailed information about a specific route.

**Parameters**:
- `path` (required): The exact path pattern from the OpenAPI spec (e.g., `/users/{id}`)
- `method` (optional): HTTP method to filter (GET, POST, PUT, DELETE, etc.)

**Returns**: Detailed route information including parameters, request body, responses, and examples.

### 3. `search_routes`
Search for routes by path, summary, description, or tags.

**Parameters**:
- `query` (required): Search query string

**Returns**: Array of matching routes with their details.

### 4. `get_api_info`
Get general information about the API.

**Returns**: API metadata including title, version, description, servers, and statistics.

### 5. `get_component`
Get a specific component from the OpenAPI spec.

**Parameters**:
- `type` (required): Component type (`schemas`, `responses`, `parameters`, `requestBodies`, `securitySchemes`)
- `name` (required): Component name

**Returns**: The requested component definition.

## Example Usage

Once configured with Claude or another MCP client, you can ask:

- "List all the API endpoints"
- "Show me details about the /users/{id} endpoint"
- "Search for authentication-related endpoints"
- "What's the User schema definition?"
- "Give me information about the POST /orders route"

## Benefits

- **Reduced Context Window Usage**: Only load what you need instead of entire spec files
- **Faster Responses**: Quick queries without parsing massive files
- **Better Discovery**: Search and filter capabilities for large APIs
- **Works with Any OpenAPI Spec**: Supports both JSON and YAML formats, OpenAPI 3.x and Swagger 2.x

## Development

This project uses [Bun](https://bun.sh) as its JavaScript runtime.

```bash
# Install dependencies
bun install

# Run the server
bun run index.ts

# Build executable
bun run build
```

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.
