const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

module.exports = function withProfileableAndroid(config) {
  if (process.env.EAS_BUILD_PROFILE !== 'android-profile') return config;
  return withAndroidManifest(config, mod => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.profileable = [{ $: { 'android:shell': 'true' } }];
    return mod;
  });
};
