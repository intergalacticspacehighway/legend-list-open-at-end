const { getDefaultConfig } = require("expo/metro-config");
const config = getDefaultConfig(__dirname);
// Some entries import `@legendapp/list`. Keep each aliased version on its own files.
config.resolver.resolveRequest = (context, name, platform) => {
  const own = /node_modules\/(list-[^/]+)\//.exec(context.originModulePath);
  return context.resolveRequest(context, own ? name.replace(/^@legendapp\/list/, own[1]) : name, platform);
};
module.exports = config;
