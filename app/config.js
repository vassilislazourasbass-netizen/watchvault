// WatchVault for the web — iCloud settings.
// The container is the same one the Mac app uses, so the website shows and edits the same collection.
window.WATCHVAULT_CONFIG = {
  containerIdentifier: 'iCloud.com.vassilis.WatchVault',

  // Create this in CloudKit Console → iCloud.com.vassilis.WatchVault → Tokens & Keys → API Token.
  // Set its Sign In Callback to "postMessage" and add this website's address under Allowed Origins.
  apiToken: '9f8f20ac6d2877b0b404aeda0f0dbe58c53d584c3ee79db87554d2a18c499569',

  // 'development' matches builds run from Xcode. Use 'production' once the schema has been deployed to
  // production in CloudKit Console (needed for the notarised DMG builds people download).
  environment: 'development'
};
