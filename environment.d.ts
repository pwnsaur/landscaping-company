import '@testing-library/jest-dom';

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      CONTENTFUL_SPACE_ID: string;
      CONTENTFUL_ACCESS_TOKEN: string;
      EMAIL_SERVICE: string;
      EMAIL_ADDRESS: string;
      EMAIL_PASSWORD: string;
      EMAIL_FROM?: string;
      EMAIL_TO?: string;
      REVALIDATE_SECRET: string;
      DEEPL_API_KEY?: string;
    }
  }
}

export {};
