/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_CUBE_URL: string;
  readonly VITE_EMBED_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
