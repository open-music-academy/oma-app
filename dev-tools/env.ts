export function getEnvAsString(name: string, defaultValue: string | null = null) {
  const value = process.env[name];
  if (value) {
    return value;
  }

  if (defaultValue) {
    return defaultValue;
  }

  throw new Error(`Missing environment variable '${name}'`);
}
