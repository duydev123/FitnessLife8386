export const logger = {
  info: (message: string, meta?: unknown) => {
    if (meta !== undefined) {
      console.log(`[INFO] ${message}`, meta);
    } else {
      console.log(`[INFO] ${message}`);
    }
  },
  warn: (message: string, meta?: unknown) => {
    if (meta !== undefined) {
      console.warn(`[WARN] ${message}`, meta);
    } else {
      console.warn(`[WARN] ${message}`);
    }
  },
  error: (message: string, meta?: unknown) => {
    if (meta !== undefined) {
      console.error(`[ERROR] ${message}`, meta);
    } else {
      console.error(`[ERROR] ${message}`);
    }
  },
};

