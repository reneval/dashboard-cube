export interface EmbedConfig {
  apiUrl: string;
  authToken: string;
  allowedOrigin?: string;
}

export interface EmbedOptions {
  dashboardId: string;
  containerId: string;
  filters?: Record<string, any>;
  theme?: 'light' | 'dark' | 'auto';
  hideControls?: boolean;
  autoRefresh?: boolean;
  refreshInterval?: number; // seconds
}

export interface EmbedInstance {
  updateFilters: (filters: Record<string, any>) => void;
  refresh: () => void;
  setTheme: (theme: 'light' | 'dark' | 'auto') => void;
  destroy: () => void;
  on: (event: string, handler: (data: any) => void) => void;
  off: (event: string, handler: (data: any) => void) => void;
}

interface MessageHandler {
  [key: string]: ((data: any) => void)[];
}

export class DashboardEmbedSDK {
  private iframe: HTMLIFrameElement | null = null;
  private config: EmbedConfig;
  private messageHandlers: MessageHandler = {};
  private embedToken: string = '';

  constructor(config: EmbedConfig) {
    this.config = config;
    this.setupMessageListener();
  }

  /**
   * Embed a dashboard in the specified container
   */
  async embed(options: EmbedOptions): Promise<EmbedInstance> {
    const container = document.getElementById(options.containerId);
    if (!container) {
      throw new Error(`Container not found: ${options.containerId}`);
    }

    // Generate secure embed URL
    const embedUrl = await this.generateEmbedUrl(options);

    // Create sandboxed iframe
    this.iframe = this.createIframe(embedUrl);
    container.appendChild(this.iframe);

    // Wait for iframe to load
    await this.waitForIframeLoad();

    // Return control instance
    return this.createEmbedInstance(options);
  }

  /**
   * Generate secure embed URL with token
   */
  private async generateEmbedUrl(options: EmbedOptions): Promise<string> {
    try {
      // Request embed token from API
      const response = await fetch(`${this.config.apiUrl}/embed/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.authToken}`,
        },
        body: JSON.stringify({
          dashboardId: options.dashboardId,
          filters: options.filters,
          theme: options.theme,
          allowedOrigin: window.location.origin,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to generate embed token');
      }

      const { token } = await response.json();
      this.embedToken = token;

      // Build embed URL
      const url = new URL(`${this.config.apiUrl}/embed`);
      url.searchParams.set('token', token);
      url.searchParams.set('dashboardId', options.dashboardId);

      if (options.theme) {
        url.searchParams.set('theme', options.theme);
      }

      if (options.hideControls) {
        url.searchParams.set('hideControls', 'true');
      }

      if (options.autoRefresh) {
        url.searchParams.set('autoRefresh', 'true');
        if (options.refreshInterval) {
          url.searchParams.set('refreshInterval', options.refreshInterval.toString());
        }
      }

      return url.toString();
    } catch (error) {
      console.error('Failed to generate embed URL:', error);
      throw error;
    }
  }

  /**
   * Create sandboxed iframe
   */
  private createIframe(src: string): HTMLIFrameElement {
    const iframe = document.createElement('iframe');
    iframe.src = src;
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    iframe.style.display = 'block';

    // Security: Sandbox with specific permissions
    iframe.setAttribute(
      'sandbox',
      'allow-scripts allow-same-origin allow-popups allow-forms'
    );

    // Additional security headers
    iframe.setAttribute('referrerpolicy', 'no-referrer');
    iframe.setAttribute('loading', 'lazy');

    return iframe;
  }

  /**
   * Wait for iframe to load
   */
  private waitForIframeLoad(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.iframe) {
        reject(new Error('Iframe not initialized'));
        return;
      }

      const timeout = setTimeout(() => {
        reject(new Error('Iframe load timeout'));
      }, 30000);

      this.iframe.addEventListener('load', () => {
        clearTimeout(timeout);
        resolve();
      });

      this.iframe.addEventListener('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });
    });
  }

  /**
   * Setup message listener for iframe communication
   */
  private setupMessageListener(): void {
    window.addEventListener('message', (event) => {
      // Validate origin
      if (!this.validateOrigin(event.origin)) {
        console.warn('Received message from untrusted origin:', event.origin);
        return;
      }

      // Handle message
      const { type, data } = event.data;
      if (type && this.messageHandlers[type]) {
        this.messageHandlers[type].forEach((handler) => handler(data));
      }
    });
  }

  /**
   * Validate message origin
   */
  private validateOrigin(origin: string): boolean {
    // Allow messages from the API domain
    const apiOrigin = new URL(this.config.apiUrl).origin;
    if (origin === apiOrigin) {
      return true;
    }

    // Allow messages from configured allowed origin
    if (this.config.allowedOrigin && origin === this.config.allowedOrigin) {
      return true;
    }

    return false;
  }

  /**
   * Send message to iframe
   */
  private sendMessage(type: string, data?: any): void {
    if (!this.iframe?.contentWindow) {
      console.warn('Iframe not available for messaging');
      return;
    }

    this.iframe.contentWindow.postMessage(
      {
        type,
        data,
        timestamp: Date.now(),
        token: this.embedToken,
      },
      '*' // In production, use specific origin
    );
  }

  /**
   * Create embed instance with control methods
   */
  private createEmbedInstance(options: EmbedOptions): EmbedInstance {
    return {
      updateFilters: (filters: Record<string, any>) => {
        this.sendMessage('updateFilters', filters);
      },

      refresh: () => {
        this.sendMessage('refresh');
      },

      setTheme: (theme: 'light' | 'dark' | 'auto') => {
        this.sendMessage('setTheme', { theme });
      },

      destroy: () => {
        if (this.iframe) {
          this.iframe.remove();
          this.iframe = null;
        }
      },

      on: (event: string, handler: (data: any) => void) => {
        if (!this.messageHandlers[event]) {
          this.messageHandlers[event] = [];
        }
        this.messageHandlers[event].push(handler);
      },

      off: (event: string, handler: (data: any) => void) => {
        if (this.messageHandlers[event]) {
          this.messageHandlers[event] = this.messageHandlers[event].filter(
            (h) => h !== handler
          );
        }
      },
    };
  }
}
