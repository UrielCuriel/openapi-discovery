# Usage Guide - OpenAPI Discovery MCP Server

This guide provides detailed information on how to use the OpenAPI Discovery MCP Server with various AI tools.

## Table of Contents
- [Setup](#setup)
- [Using with Claude Desktop](#using-with-claude-desktop)
- [Using with GitHub Copilot](#using-with-github-copilot)
- [Tool Reference](#tool-reference)
- [Examples](#examples)
- [Troubleshooting](#troubleshooting)

## Setup

### 1. Install Dependencies

```bash
bun install
```

### 2. Configure Environment

Create a `.env` file or set the environment variable.

**For local files:**
```bash
# Linux/macOS
export OPENAPI_SPEC_PATH=/path/to/your/openapi.yaml

# Windows (PowerShell)
$env:OPENAPI_SPEC_PATH = "C:\path\to\your\openapi.yaml"

# Windows (CMD)
set OPENAPI_SPEC_PATH=C:\path\to\your\openapi.yaml
```

**For remote URLs:**
```bash
# Linux/macOS
export OPENAPI_SPEC_URL=https://api.example.com/openapi.json

# Windows (PowerShell)
$env:OPENAPI_SPEC_URL = "https://api.example.com/openapi.json"

# Windows (CMD)
set OPENAPI_SPEC_URL=https://api.example.com/openapi.json
```

**Note**: Set only ONE of `OPENAPI_SPEC_PATH` or `OPENAPI_SPEC_URL`, not both.

### 3. Test the Server

```bash
bun run test
```

## Using with Claude Desktop

### Configuration

1. Find your Claude Desktop configuration file:
   - **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`

2. Add the OpenAPI Discovery server:

**For local files:**
```json
{
  "mcpServers": {
    "openapi-discovery": {
      "command": "bun",
      "args": ["run", "/absolute/path/to/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_PATH": "/absolute/path/to/your/openapi.yaml"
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
      "args": ["run", "/absolute/path/to/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_URL": "https://api.example.com/openapi.json"
      }
    }
  }
}
```

3. Restart Claude Desktop

### Using in Claude

Once configured, you can ask Claude things like:

```
"List all available API endpoints"

"Show me details about the GET /users/{id} endpoint"

"Search for authentication-related routes"

"What's the structure of the User schema?"

"Show me all POST endpoints"

"What parameters does the /pets endpoint accept?"
```

Claude will use the MCP tools to efficiently query your OpenAPI spec without loading the entire file into context.

## Using with GitHub Copilot

GitHub Copilot CLI support for MCP is evolving. Check the latest documentation for MCP integration.

### Configuration (if supported)

Add to your MCP configuration file or use as a command:

```bash
# Run directly
OPENAPI_SPEC_PATH=/path/to/spec.yaml bun run index.ts
```

## Tool Reference

### list_routes

Lists all available routes in the API.

**Input**: None

**Output**: Array of routes with:
- `path`: The endpoint path (e.g., `/users/{id}`)
- `methods`: Array of HTTP methods (e.g., `["GET", "POST"]`)
- `summary`: Brief description of the endpoint

**Example Response**:
```json
[
  {
    "path": "/pets",
    "methods": ["GET", "POST"],
    "summary": "List all pets"
  },
  {
    "path": "/pets/{petId}",
    "methods": ["GET", "PUT", "DELETE"],
    "summary": "Get a pet by ID"
  }
]
```

### get_route_details

Get detailed information about a specific route.

**Input**:
- `path` (required): Exact path from OpenAPI spec (e.g., `/users/{id}`)
- `method` (optional): HTTP method to filter (e.g., `GET`, `POST`)

**Output**: Detailed route information including:
- Parameters (path, query, header)
- Request body schema
- Response schemas
- Examples
- Security requirements

**Example Request**:
```json
{
  "path": "/pets/{petId}",
  "method": "GET"
}
```

**Example Response**:
```json
{
  "path": "/pets/{petId}",
  "method": "GET",
  "operation": {
    "summary": "Get a pet by ID",
    "description": "Returns a single pet by ID",
    "parameters": [...],
    "responses": {...}
  }
}
```

### search_routes

Search for routes by keyword.

**Input**:
- `query` (required): Search string

**Output**: Array of matching routes with details

Searches in:
- Path patterns
- Operation summaries
- Operation descriptions
- Tags

**Example Request**:
```json
{
  "query": "user"
}
```

### get_api_info

Get general API information.

**Input**: None

**Output**: API metadata:
- Title and version
- Description
- Server URLs
- Path count
- Component availability

**Example Response**:
```json
{
  "version": "3.0.0",
  "info": {
    "title": "Sample Pet Store API",
    "version": "1.0.0",
    "description": "A sample API"
  },
  "servers": [...],
  "pathCount": 4,
  "hasComponents": true
}
```

### get_component

Get a specific reusable component.

**Input**:
- `type` (required): Component type
  - `schemas`
  - `responses`
  - `parameters`
  - `requestBodies`
  - `securitySchemes`
- `name` (required): Component name

**Output**: Component definition

**Example Request**:
```json
{
  "type": "schemas",
  "name": "Pet"
}
```

**Example Response**:
```json
{
  "type": "object",
  "required": ["id", "name"],
  "properties": {
    "id": {
      "type": "integer",
      "format": "int64"
    },
    "name": {
      "type": "string"
    }
  }
}
```

## Examples

### Example 1: Discover Available Endpoints

**Ask**: "What endpoints are available in this API?"

**Tool Used**: `list_routes`

**Result**: Get a complete list of all paths and their methods

### Example 2: Understand a Specific Endpoint

**Ask**: "How do I create a new pet?"

**Tool Used**: `get_route_details` with `path="/pets"` and `method="POST"`

**Result**: Get complete information about request body, parameters, and responses

### Example 3: Find Related Endpoints

**Ask**: "Show me all authentication-related endpoints"

**Tool Used**: `search_routes` with `query="auth"`

**Result**: Find all endpoints tagged or described with authentication

### Example 4: Understand Data Structures

**Ask**: "What fields does a User object have?"

**Tool Used**: `get_component` with `type="schemas"` and `name="User"`

**Result**: Get the complete User schema definition

## Troubleshooting

### Server Not Starting

**Issue**: `Either OPENAPI_SPEC_PATH or OPENAPI_SPEC_URL environment variable must be set`

**Solution**: Make sure one of the environment variables is set before starting the server:

**For local files:**
```bash
export OPENAPI_SPEC_PATH=/path/to/your/openapi.yaml
```

**For remote URLs:**
```bash
export OPENAPI_SPEC_URL=https://api.example.com/openapi.json
```

### File Not Found

**Issue**: `ENOENT: no such file or directory`

**Solution**: Use absolute paths in the configuration:
```bash
# Get absolute path (Linux/macOS)
realpath openapi.yaml

# Get absolute path (Windows PowerShell)
Resolve-Path openapi.yaml
```

### Parse Error

**Issue**: `Error parsing OpenAPI spec`

**Solution**: 
1. Validate your OpenAPI spec with a validator
2. Ensure the file is valid JSON or YAML
3. Check for syntax errors

### Claude Not Seeing Tools

**Issue**: Tools not appearing in Claude

**Solution**:
1. Verify the configuration file path is correct
2. Restart Claude Desktop completely
3. Check the Claude logs for errors
4. Ensure the `command` path uses absolute paths

### Permission Denied

**Issue**: `EACCES: permission denied`

**Solution**: 
1. Ensure the index.ts file has execute permissions (Linux/macOS):
   ```bash
   chmod +x index.ts
   ```
2. Verify Bun is installed and accessible

## Advanced Usage

### Multiple OpenAPI Specs

To use multiple specs, create multiple server configurations:

```json
{
  "mcpServers": {
    "openapi-api1": {
      "command": "bun",
      "args": ["run", "/path/to/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_PATH": "/path/to/api1.yaml"
      }
    },
    "openapi-api2": {
      "command": "bun",
      "args": ["run", "/path/to/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_PATH": "/path/to/api2.yaml"
      }
    }
  }
}
```

### Using Compiled Binary

For faster startup, compile the server:

```bash
bun run build
```

Then update your configuration to use the binary:

```json
{
  "command": "/path/to/openapi-discovery/openapi-discovery",
  "env": {
    "OPENAPI_SPEC_PATH": "/path/to/openapi.yaml"
  }
}
```

### Remote OpenAPI Specs

You can now use remote specs directly via URL without downloading:

```bash
export OPENAPI_SPEC_URL=https://api.example.com/openapi.json
```

Or configure in Claude Desktop:
```json
{
  "env": {
    "OPENAPI_SPEC_URL": "https://api.example.com/openapi.json"
  }
}
```

## Tips

1. **Use absolute paths**: Always use absolute paths in configuration to avoid issues
2. **Restart after changes**: Restart Claude Desktop after modifying the configuration
3. **Test locally first**: Use `bun run test` to verify the server works before integrating
4. **Keep specs updated**: Regenerate or update your OpenAPI spec regularly
5. **Start with get_api_info**: Use this tool first to understand the API structure

## Support

For issues and questions:
1. Check the GitHub repository issues
2. Review the test.ts file for usage examples
3. Validate your OpenAPI spec with online validators
