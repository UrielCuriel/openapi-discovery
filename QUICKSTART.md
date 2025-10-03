# OpenAPI Discovery MCP Server - Quick Start

## 🚀 Quick Start

**For local files:**

1. **Set your OpenAPI spec path**:
   ```bash
   export OPENAPI_SPEC_PATH=/path/to/your/openapi.yaml
   ```

2. **Run the server**:
   ```bash
   bun run index.ts
   ```

**For remote URLs:**

1. **Set your OpenAPI spec URL**:
   ```bash
   export OPENAPI_SPEC_URL=https://api.example.com/openapi.json
   ```

2. **Run the server**:
   ```bash
   bun run index.ts
   ```

3. **Test it works**:
   ```bash
   bun run test
   ```

## 🔧 Integration with Claude Desktop

**Windows**: Edit `%APPDATA%\Claude\claude_desktop_config.json`

**macOS/Linux**: Edit `~/Library/Application Support/Claude/claude_desktop_config.json`

Add this configuration:

**For local files:**
```json
{
  "mcpServers": {
    "openapi-discovery": {
      "command": "bun",
      "args": ["run", "/FULL/PATH/TO/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_PATH": "/FULL/PATH/TO/your/openapi.yaml"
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
      "args": ["run", "/FULL/PATH/TO/openapi-discovery/index.ts"],
      "env": {
        "OPENAPI_SPEC_URL": "https://api.example.com/openapi.json"
      }
    }
  }
}
```

**Important**: Use absolute paths!

## 💬 Example Prompts for Claude

Once configured, try these prompts:

- "List all available API endpoints"
- "Show me the details of the GET /users/{id} endpoint"
- "Search for all authentication-related routes"
- "What's the User schema structure?"
- "Show me all POST endpoints"
- "What parameters does the /pets endpoint accept?"

## 🛠️ Available Tools

| Tool | Purpose |
|------|---------|
| `list_routes` | Get all API endpoints |
| `get_route_details` | Get detailed info about a specific route |
| `search_routes` | Search routes by keyword |
| `get_api_info` | Get general API information |
| `get_component` | Get schema/component definitions |

## 📖 Documentation

- [README.md](README.md) - Full documentation
- [USAGE.md](USAGE.md) - Detailed usage guide
- [example-openapi.yaml](example-openapi.yaml) - Example OpenAPI spec

## 🧪 Testing

Run the test suite:
```bash
bun run test
```

## 📦 Building

Create a standalone executable:
```bash
bun run build
./openapi-discovery
```

## 🎯 Why Use This?

- ✅ **Save Context**: Don't load entire 10k+ line spec files
- ✅ **Fast Queries**: Get only the information you need
- ✅ **Better Discovery**: Search and filter large APIs
- ✅ **Universal**: Works with OpenAPI 3.x and Swagger 2.x
- ✅ **Any Format**: Supports both JSON and YAML

## 🐛 Troubleshooting

**Server not starting?**
- Verify `OPENAPI_SPEC_PATH` or `OPENAPI_SPEC_URL` is set
- Only set ONE of them, not both
- Use absolute paths for local files
- Check file exists and is readable (for local files)
- Verify URL is accessible (for remote URLs)

**Claude not seeing tools?**
- Restart Claude Desktop completely
- Verify configuration file location
- Check for JSON syntax errors
- Ensure absolute paths are used

## 📝 License

MIT License - See [LICENSE](LICENSE) file
