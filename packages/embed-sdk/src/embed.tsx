import React from 'react';
import ReactDOM from 'react-dom/client';
import { EmbedViewerApp } from './components/EmbedViewer';
import './embed.css';

/**
 * Entry point for the embed viewer application
 *
 * This file is built as a separate bundle that can be loaded
 * in an iframe for secure dashboard embedding.
 */

const root = document.getElementById('root');

if (!root) {
  throw new Error('Root element not found');
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <EmbedViewerApp />
  </React.StrictMode>
);
