/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_ROUTER?: 'path' | 'hash';
  readonly VITE_BASE?: string;
  /** Set to "off" to light 3D scenes without the HDRI file (preview builds). */
  readonly VITE_HDRI?: string;
}
