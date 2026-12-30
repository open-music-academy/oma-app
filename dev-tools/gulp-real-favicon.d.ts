declare module 'gulp-real-favicon' {
  // The options are those of realfavicongenerator.net's API
  const realFavicon: {
    generateFavicon(options: Record<string, unknown>, callback: () => void): void;
    checkForUpdates(currentVersion: string, callback: (error?: unknown) => void): void;
  };
  export default realFavicon;
}
