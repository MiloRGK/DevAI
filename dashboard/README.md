# DevAI Visual Context Dashboard

A beautiful, interactive web dashboard for visualizing and managing DevAI context data. Provides real-time insights into your project's patterns, team collaboration, AI integrations, and code analytics.

## 🌟 Features

- **Real-time Context Visualization** - See your project patterns, rules, and metrics in interactive charts
- **Team Collaboration Hub** - Monitor team consensus, conflicts, and collaboration metrics
- **AI Integration Status** - Track all connected AI tools and their performance
- **Interactive Context Map** - Explore your project structure in tree, graph, or hierarchy views
- **Pattern Analytics** - Analyze code patterns with filtering and search capabilities
- **Live Activity Feed** - Real-time updates on context changes and team activities
- **Responsive Design** - Works perfectly on desktop, tablet, and mobile devices

## 🚀 Quick Start

### Prerequisites

- Node.js 16+ (for running with DevAI)
- Modern web browser (Chrome, Firefox, Safari, Edge)
- DevAI core system running

### Installation

1. **Via DevAI CLI** (Recommended)
   ```bash
   devai dashboard --open
   ```

2. **Direct Access**
   - Navigate to the `/dashboard` folder in your DevAI installation
   - Open `index.html` in your browser
   - Or serve via HTTP server for full functionality

3. **Development Server**
   ```bash
   cd dashboard
   npx serve .
   # Open http://localhost:3000
   ```

## 📊 Dashboard Sections

### Overview Tab
- **Quick Stats**: File count, lines of code, patterns, rules
- **Project Health**: Consistency, coverage, and quality metrics
- **Technology Stack**: Visual representation of your tech stack
- **Recent Activity**: Live feed of context changes
- **AI Integrations**: Status of connected AI tools
- **Quick Actions**: One-click operations (update, sync, export)

### Context Map Tab
- **Tree View**: Hierarchical project structure
- **Graph View**: Network visualization of relationships
- **Hierarchy View**: Layered architectural representation
- **Interactive Navigation**: Expand/collapse, zoom, pan

### Patterns Tab
- **Pattern Cards**: Visual representation of detected patterns
- **Category Filtering**: Filter by naming, structure, architecture, testing
- **Search Functionality**: Find patterns by name or description
- **Confidence Levels**: High/Medium/Low pattern confidence indicators
- **Usage Statistics**: Pattern adoption percentages

### Team Tab
- **Member Overview**: Team member profiles and status
- **Pattern Consensus**: Visual consensus levels across patterns
- **Conflict Resolution**: Active pattern conflicts and resolutions
- **Collaboration Metrics**: Team performance indicators
- **Mentorship Tracking**: Mentor-mentee relationships

### AI Tools Tab
- **Integration Status**: Connected AI tools and their health
- **Performance Metrics**: Success rates, response times
- **Configuration Management**: Settings for each integration
- **Usage Analytics**: How team uses different AI tools

### Analytics Tab
- **Code Metrics**: Lines of code, file counts, complexity
- **Pattern Evolution**: How patterns change over time
- **Team Performance**: Individual and collective metrics
- **Predictive Insights**: AI-powered recommendations

### AI Coaching Tab
- **Interaction Analysis**: AI conversation patterns
- **Success Metrics**: Successful vs failed AI interactions
- **Improvement Suggestions**: Recommendations for better AI usage
- **Learning Progress**: Team AI proficiency over time

## 🎨 Customization

### Themes

The dashboard uses CSS custom properties for easy theming:

```css
:root {
  --primary-color: #6366f1;
  --secondary-color: #8b5cf6;
  --background: #0f172a;
  --surface: #1e293b;
  --text-primary: #f1f5f9;
}
```

### Layout

Modify grid layouts in `styles.css`:

```css
.overview-grid {
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}
```

## 🔌 API Integration

### WebSocket Connection

The dashboard connects to DevAI via WebSocket for real-time updates:

```javascript
// Default connection
ws://localhost:3333

// Custom port via URL parameter
?port=8080

// Stored in localStorage
localStorage.setItem('devai-ws-port', '8080');
```

### REST API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/project` | GET | Project context and metrics |
| `/api/patterns` | GET | Detected patterns and rules |
| `/api/team` | GET | Team data and collaboration |
| `/api/integrations` | GET | AI tool integration status |
| `/api/update-context` | POST | Trigger context update |
| `/api/toggle-watcher` | POST | Enable/disable file watcher |
| `/api/sync-team` | POST | Synchronize team context |

### Message Types

WebSocket messages follow this format:

```javascript
{
  type: 'contextUpdate' | 'fileChange' | 'teamUpdate' | 'integrationStatus' | 'activity',
  data: { ... }
}
```

## 🛠️ Development

### File Structure

```
dashboard/
├── index.html          # Main dashboard HTML
├── styles.css          # Complete styling system
├── dashboard.js        # Core dashboard logic
├── README.md          # This documentation
└── assets/            # Images, icons, fonts
```

### Key Classes

- `DevAIDashboard`: Main dashboard controller
- `Chart.js`: Charting functionality
- `D3.js`: Advanced visualizations (context graphs)

### Adding New Tabs

1. Add navigation item:
```html
<div class="nav-item" data-tab="newtab">
  <i class="fas fa-icon"></i>
  <span>New Tab</span>
</div>
```

2. Add tab content:
```html
<div class="tab-content" id="newtab-tab">
  <!-- Tab content -->
</div>
```

3. Handle in JavaScript:
```javascript
loadTabData(tabName) {
  switch (tabName) {
    case 'newtab':
      this.loadNewTabData();
      break;
  }
}
```

## 📱 Mobile Support

The dashboard is fully responsive with mobile-optimized layouts:

- **Collapsible Sidebar**: Navigation collapses to icons on mobile
- **Touch-Friendly**: All interactions work with touch gestures
- **Adaptive Grids**: Charts and cards reflow for smaller screens
- **Performance Optimized**: Efficient rendering on mobile devices

## 🔧 Configuration

### Dashboard Settings

Configure dashboard behavior via URL parameters or localStorage:

```javascript
// URL Parameters
?theme=dark&update_interval=30&auto_refresh=true

// localStorage Configuration
localStorage.setItem('dashboard-config', JSON.stringify({
  theme: 'dark',
  updateInterval: 30000,
  autoRefresh: true,
  defaultTab: 'overview',
  chartAnimations: true
}));
```

### Chart Configuration

Customize Chart.js defaults:

```javascript
Chart.defaults.color = '#f1f5f9';
Chart.defaults.backgroundColor = '#6366f1';
Chart.defaults.borderColor = '#4f46e5';
```

## 🚨 Troubleshooting

### Common Issues

**Dashboard Not Loading:**
- Check DevAI service is running
- Verify WebSocket port is correct
- Check browser console for errors

**Real-time Updates Not Working:**
- Ensure WebSocket connection is established
- Check firewall/proxy settings
- Verify DevAI WebSocket server is enabled

**Charts Not Displaying:**
- Ensure Chart.js is loaded properly
- Check data format matches chart expectations
- Verify canvas elements exist in DOM

**Performance Issues:**
- Reduce update frequency in settings
- Disable chart animations for better performance
- Use smaller datasets for large projects

### Debug Mode

Enable debug logging:

```javascript
localStorage.setItem('dashboard-debug', 'true');
// Reload page to see debug output in console
```

## 🔄 Auto-Updates

The dashboard automatically:
- Refreshes data every 30 seconds
- Reconnects WebSocket on disconnect
- Updates charts when data changes
- Syncs with team context changes
- Refreshes integration status

Configure update intervals:

```javascript
// In dashboard.js
this.updateInterval = 30000; // 30 seconds
```

## 📈 Performance

### Optimization Features

- **Lazy Loading**: Tabs load content on demand
- **Virtual Scrolling**: Efficient handling of large lists
- **Debounced Updates**: Prevents excessive re-renders
- **Cached Requests**: Reduces API calls
- **Efficient DOM Updates**: Minimal DOM manipulation

### Memory Management

- **Chart Cleanup**: Properly destroys Chart.js instances
- **WebSocket Management**: Handles connection cleanup
- **Event Listener Cleanup**: Removes listeners on destroy
- **Interval Clearing**: Cleans up update timers

## 🎯 Future Enhancements

- [ ] Dark/Light theme toggle
- [ ] Custom dashboard layouts
- [ ] Export dashboard as PDF
- [ ] Advanced filtering and sorting
- [ ] Integration with more AI tools
- [ ] Advanced team analytics
- [ ] Historical pattern tracking
- [ ] Custom visualization plugins

## 📄 License

This dashboard is part of the DevAI project and follows the same MIT license.

---

**Experience your codebase like never before with DevAI's Visual Dashboard!** 🚀