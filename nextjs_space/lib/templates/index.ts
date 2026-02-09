import type { Template, TemplateFile } from '../types'

// Basic Dashboard Template
const basicDashboardFiles: TemplateFile[] = [
  {
    path: 'src/App.tsx',
    content: `import React from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import './styles.css';

export default function App() {
  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <Dashboard />
      </main>
    </div>
  );
}
`,
  },
  {
    path: 'src/components/Sidebar.tsx',
    content: `import React from 'react';

export default function Sidebar() {
  const menuItems = [
    { icon: '🏠', label: 'Home' },
    { icon: '📊', label: 'Analytics' },
    { icon: '⚙️', label: 'Settings' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Dashboard</h2>
      </div>
      <nav className="sidebar-nav">
        {menuItems.map((item, index) => (
          <a key={index} href="#" className="nav-item">
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </a>
        ))}
      </nav>
    </aside>
  );
}
`,
  },
  {
    path: 'src/components/Dashboard.tsx',
    content: `import React from 'react';

export default function Dashboard() {
  const stats = [
    { label: 'Total Users', value: '1,234' },
    { label: 'Revenue', value: '$12,345' },
    { label: 'Active Projects', value: '42' },
  ];

  return (
    <div className="dashboard">
      <h1>Welcome to your Dashboard</h1>
      <div className="stats-grid">
        {stats.map((stat, index) => (
          <div key={index} className="stat-card">
            <h3>{stat.label}</h3>
            <p className="stat-value">{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
`,
  },
  {
    path: 'src/styles.css',
    content: `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.app-container {
  display: flex;
  min-height: 100vh;
  background: #0f172a;
  color: #e2e8f0;
}

.sidebar {
  width: 250px;
  background: #1e293b;
  padding: 1rem;
}

.sidebar-header h2 {
  padding: 1rem;
  border-bottom: 1px solid #334155;
}

.sidebar-nav {
  margin-top: 1rem;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  color: #94a3b8;
  text-decoration: none;
  border-radius: 0.5rem;
  transition: all 0.2s;
}

.nav-item:hover {
  background: #334155;
  color: #f1f5f9;
}

.main-content {
  flex: 1;
  padding: 2rem;
}

.dashboard h1 {
  margin-bottom: 2rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
}

.stat-card {
  background: #1e293b;
  padding: 1.5rem;
  border-radius: 0.75rem;
  border: 1px solid #334155;
}

.stat-card h3 {
  color: #94a3b8;
  font-size: 0.875rem;
  margin-bottom: 0.5rem;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: 600;
  color: #3b82f6;
}
`,
  },
  {
    path: 'package.json',
    content: `{
  "name": "dashboard-app",
  "version": "1.0.0",
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  }
}
`,
  },
]

export const templates: Template[] = [
  {
    id: 'basic-dashboard',
    name: 'Dashboard Básico',
    description: 'Estructura simple con sidebar y contenido principal. Ideal para paneles de control y admin.',
    files: basicDashboardFiles,
  },
]

export function getTemplateById(id: string): Template | undefined {
  return templates.find(t => t.id === id)
}

export function cloneTemplate(template: Template): TemplateFile[] {
  return template.files.map(file => ({
    path: file.path,
    content: file.content,
  }))
}
