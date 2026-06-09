/// <reference types="vite/client" />

interface Window {
  teleprompterDesktop?: {
    openTeleprompter: () => Promise<void>
  }
}
