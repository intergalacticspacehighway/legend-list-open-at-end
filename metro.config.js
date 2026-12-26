const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
// The keyboard entry imports `@legendapp/list`. Keep each aliased version on its own files.
config.resolver.resolveRequest = (context, name, platform) => {
  const own = /node_modules\/(list-v[^/]+)\//.exec(context.originModulePath);
  return context.resolveRequest(context, own ? name.replace(/^@legendapp\/list/, own[1]) : name, platform);
};
module.exports = config;
