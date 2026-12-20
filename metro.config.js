const { getDefaultConfig } = require("expo/metro-config");
const http = require("node:http");
const https = require("node:https");

const config = getDefaultConfig(__dirname);
config.transformer = {
  ...config.transformer,
  babelTransformerPath: require.resolve("react-native-svg-transformer/expo"),
};
config.resolver = {
  ...config.resolver,
  assetExts: config.resolver.assetExts.filter((ext) => ext !== "svg"),
  sourceExts: [...config.resolver.sourceExts, "svg"],
};
const upstream = new URL(
  process.env.EXPO_PUBLIC_API_URL || "https://api.share-brasil.com",
);
const transport = upstream.protocol === "http:" ? http : https;

config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  if (!req.url?.startsWith("/api/")) return middleware(req, res, next);

  const proxied = transport.request(
    new URL(req.url, upstream),
    {
      method: req.method,
      headers: { ...req.headers, host: upstream.host },
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    },
  );
  proxied.on("error", () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(proxied);
};

module.exports = config;
