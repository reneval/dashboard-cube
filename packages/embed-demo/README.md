# Embed SDK Demo

A standalone React application demonstrating the Dashboard Embed SDK with interactive examples and mock data.

## Overview

This demo showcases the key features of the `@dashboard/embed-sdk` package:

- **Basic Embedding**: Learn how to embed dashboards with minimal configuration
- **Filter Controls**: Explore dynamic filtering and real-time data manipulation
- **Dashboard Builder**: Build custom dashboards with drag-and-drop widgets

All examples run entirely in the browser using mock data - no backend required!

## Features

- 🔒 **Secure by Design** - JWT-based authentication with token management
- 🎨 **Customizable** - Control themes, filters, and dashboard behavior
- 📊 **Interactive** - Update filters, refresh data, and control dashboards programmatically
- ⚡ **Lightweight** - Minimal footprint with sandboxed iframes

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- This is a workspace package in the dashboard-ui monorepo

### Installation

From the monorepo root:

\`\`\`bash
npm install
\`\`\`

### Running the Demo

\`\`\`bash
# From the embed-demo package directory
cd packages/embed-demo
npm run dev
\`\`\`

The demo will open automatically at [http://localhost:5175](http://localhost:5175)

### Building for Production

\`\`\`bash
npm run build
npm run preview  # Preview the production build
\`\`\`

## Project Structure

\`\`\`
embed-demo/
├── src/
│   ├── components/       # Reusable React components
│   │   ├── Navigation.tsx
│   │   ├── CodeExample.tsx
│   │   └── DemoContainer.tsx
│   ├── pages/           # Demo pages
│   │   ├── Home.tsx
│   │   ├── BasicEmbedding.tsx
│   │   ├── FilterControls.tsx
│   │   └── DashboardBuilder.tsx
│   ├── data/            # Mock data
│   │   ├── mockDashboards.ts
│   │   ├── mockWidgets.ts
│   │   └── mockFilters.ts
│   ├── services/        # Mock API service
│   │   └── mockApi.ts
│   ├── styles/          # CSS styles
│   │   └── demo.css
│   ├── App.tsx          # Main app component
│   └── main.tsx         # Entry point
├── index.html           # HTML template
├── package.json
├── vite.config.ts
└── README.md
\`\`\`

## Demo Pages

### 1. Home
Landing page with:
- Overview of the Embed SDK
- Key features
- Quick start guide
- Links to interactive demos

### 2. Basic Embedding
Demonstrates:
- SDK initialization
- Basic dashboard embedding
- Dashboard selection
- Code examples

### 3. Filter Controls
Shows:
- Dynamic filter controls
- Multi-select filters
- Date range filtering
- Real-time filter updates

### 4. Dashboard Builder
Illustrates:
- Widget catalog browser
- Drag-and-drop interface (mock)
- Widget configuration
- Dashboard save functionality

## Mock Data

The demo includes comprehensive mock data:

### Dashboards
- **Security Overview**: Vulnerability metrics and trends
- **Compliance Status**: Compliance score and standards
- **Asset Inventory**: Asset distribution and details

### Widgets
- 10+ pre-configured widget templates
- Metrics, charts, and tables
- Customizable visualizations

### Filters
- Severity levels
- Status options
- Date ranges
- Asset types
- Compliance standards

## API Simulation

The `mockApi.ts` service simulates the backend API:

\`\`\`typescript
// Generate embed token
await mockApi.generateEmbedToken({
  dashboardId: 'security-overview',
  filters: { severity: ['Critical'] },
  theme: 'light'
});

// Verify token
await mockApi.verifyEmbedToken(token);

// Get dashboard
await mockApi.getDashboard(dashboardId);
\`\`\`

## Technology Stack

- **React 19** - UI framework
- **TypeScript** - Type safety
- **React Router 7** - Client-side routing
- **Vite** - Build tool and dev server
- **@dashboard/embed-sdk** - Dashboard embedding SDK
- **@dashboard/core** - Core types and utilities
- **@dashboard/dashboard-builder** - Dashboard builder components

## Development

### Available Scripts

- \`npm run dev\` - Start development server (port 5175)
- \`npm run build\` - Build for production
- \`npm run preview\` - Preview production build
- \`npm run lint\` - Run ESLint

### Adding New Examples

1. Create a new page component in \`src/pages/\`
2. Add the route in \`src/App.tsx\`
3. Add a navigation link in \`src/components/Navigation.tsx\`
4. Create any necessary mock data in \`src/data/\`

## Integration with Real Backend

To connect this demo to a real backend:

1. Replace the mock API service with actual HTTP calls
2. Update environment variables for API URLs
3. Implement real JWT token handling
4. Connect to actual dashboard data sources

Example:

\`\`\`typescript
// Replace mockApi.ts with real API calls
import axios from 'axios';

export const generateEmbedToken = async (data) => {
  const response = await axios.post('/api/embed/token', data);
  return response.data;
};
\`\`\`

## Troubleshooting

### Port Already in Use
If port 5175 is already in use:
1. Change the port in \`vite.config.ts\`
2. Update the port in \`package.json\` dev script

### Module Resolution Errors
Ensure you've installed dependencies from the monorepo root:
\`\`\`bash
cd /Users/stishenko/dev/jappware/dashboard-ui
npm install
\`\`\`

### Type Errors
The demo uses path aliases to reference other packages. If you see type errors, check:
- \`tsconfig.json\` paths configuration
- \`vite.config.ts\` resolve.alias settings

## Contributing

This demo is part of the dashboard-ui monorepo. To contribute:

1. Create a feature branch
2. Make your changes
3. Test locally with \`npm run dev\`
4. Submit a pull request

## License

[Add your license here]

## Support

For issues or questions:
- Check the main [dashboard-ui documentation](../../README.md)
- Open an issue in the repository
- Contact the development team

---

**Note**: This is a demonstration application using mock data. For production use, integrate with the actual backend API and authentication system.
