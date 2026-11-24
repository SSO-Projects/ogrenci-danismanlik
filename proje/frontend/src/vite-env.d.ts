/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_MODU?: 'mock' | 'http';
  readonly VITE_API_TABAN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
