export const getClientOrigins = () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const configuredOrigins = [
    process.env.CLIENT_URL,
    process.env.CLIENT_URLS
  ]
    .filter(Boolean)
    .join(',') || (isProduction ? '' : 'http://localhost:5173');

  if (isProduction && !configuredOrigins.trim()) {
    throw new Error(
      'Set CLIENT_URL or CLIENT_URLS before starting in production.'
    );
  }

  return configuredOrigins
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      let url;

      try {
        url = new URL(value);
      } catch {
        throw new Error(`Invalid client origin: ${value}`);
      }

      if (
        url.origin === 'null' ||
        url.pathname !== '/' ||
        url.search ||
        url.hash
      ) {
        throw new Error(`Client URLs must be origins without paths: ${value}`);
      }

      if (isProduction && url.protocol !== 'https:') {
        throw new Error(`Production client origins must use HTTPS: ${value}`);
      }

      return url.origin;
    });
};
