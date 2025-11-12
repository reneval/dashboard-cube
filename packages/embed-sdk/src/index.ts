/**
 * Dashboard Embed SDK
 *
 * This package provides a secure SDK for embedding dashboards
 * in external applications with token-based authentication.
 */

// Main SDK
export {
  DashboardEmbedSDK,
  type EmbedConfig,
  type EmbedOptions,
  type EmbedInstance,
} from './sdk/DashboardEmbedSDK';

// JWT Services
export {
  JWTService,
  TokenBlacklistService,
  getJWTService,
  getTokenBlacklistService,
  type EmbedTokenPayload,
  type GenerateTokenOptions,
  type VerifyTokenResult,
} from './security/jwt.service';

// Embed Viewer Component
export {
  EmbedViewer,
  EmbedViewerApp,
} from './components/EmbedViewer';
