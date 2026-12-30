// The animal identifier's engine (onnxruntime-react-native 1.24.3) still asks Gradle for "VersionNumber",
// which Gradle 9 no longer has, so the Android build would stop. This gives it a small stand-in.
const { withProjectBuildGradle } = require('expo/config-plugins');

const STAND_IN = `
// For onnxruntime-react-native, see plugins/with-identifier-engine.js
ext.VersionNumber = [parse: { String text -> text.tokenize('.')[0..1].inject(0) { sum, part -> sum * 1000 + part.toInteger() } }]
`;

module.exports = (config) =>
  withProjectBuildGradle(config, (config) => {
    if (!config.modResults.contents.includes('ext.VersionNumber')) config.modResults.contents += STAND_IN;
    return config;
  });
