const { existsSync } = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('onnx');

// Each part of the app is only got ready when it's first used, which makes the app open faster.
const options = config.transformer.getTransformOptions;
config.transformer.getTransformOptions = async (...args) => {
  const given = (await options?.(...args)) ?? {};
  return { ...given, transform: { ...given.transform, inlineRequires: true } };
};

// The animal identifier's files are private, so they aren't in the project on GitHub. When they are in
// the folder "identifier", they go into the app. When they aren't, the app is built without them.
const FILES = { 'identifier-model': 'kruger_m3.onnx', 'identifier-labels': 'labels.json' };
const whole = Object.values(FILES).every((name) => existsSync(path.join(__dirname, 'identifier', name)));
const before = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  if (FILES[name]) return whole ? context.resolveRequest(context, path.join(__dirname, 'identifier', FILES[name]), platform) : { type: 'empty' };
  return (before ?? context.resolveRequest)(context, name, platform);
};

module.exports = config;
