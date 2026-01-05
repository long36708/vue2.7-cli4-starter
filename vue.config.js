const path = require("node:path");
process.env.VUE_APP_VERSION = require("./package.json").version;
module.exports = {
  lintOnSave: false,

  devServer: {
    progress: true,
    open: true,
    https: false,
    overlay: {
      warnings: false,
      errors: true,
    },
    port: 8000,
    host: "0.0.0.0",
    compress: false,
    headers: {
      "Access-Control-Allow-Origin": "*",
    },
    // proxy: {
    //   '/api/': {
    //     target: target,
    //     changeOrigin: true,
    //     ws: true,
    //     pathRewrite: {
    //       '^/api/': '/api/'
    //     }
    //   },
    // },
  },
  chainWebpack: (config) => {
    // Fix for mediainfo.js - use import-meta-loader to handle import.meta
    config.module
      .rule("import-meta")
      .test(/mediainfo\.js/)
      .use("import-meta-loader")
      .loader("@open-wc/webpack-import-meta-loader")
      .end();

    // Fix for mediainfo.js - include src and CommonJS files, exclude ESM files
    // config.module
    //   .rule("js")
    //   .include.add(path.resolve(__dirname, "src"))
    //   .add(/node_modules[\\/]mediainfo\.js[\\/]dist[\\/]cjs/)
    //   .end()
    //   .exclude.add(/node_modules[\\/]mediainfo\.js[\\/]dist[\\/]esm/)
    //   .add(/\.worker\.js$/);

    // config.resolve.modules.add(path.resolve(__dirname, "src"), "node_modules");

    config.resolve.alias.set("@", path.resolve(__dirname, "src"));
    config.resolve.alias.set(
      "shiki/bundle/web",
      path.resolve(__dirname, "node_modules/shiki/dist/bundle-web.mjs")
    );
    // config.resolve.alias.set(
    //   "@shikijs/langs",
    //   path.resolve(__dirname, "node_modules/shiki/dist/langs")
    // );
    // config.resolve.alias.set(
    //   "@shikijs/themes",
    //   path.resolve(__dirname, "node_modules/shiki/dist/themes")
    // );

    config.resolve.alias.set(
      "shiki/engine/oniguruma",
      path.resolve(__dirname, "node_modules/shiki/dist/engine-oniguruma.mjs")
    );
    config.resolve.alias.set(
      "shiki",
      path.resolve(__dirname, "node_modules/shiki/dist")
    );
    config.resolve.alias.set(
      "@shikijs/engine-oniguruma",
      path.resolve(__dirname, "node_modules/@shikijs/engine-oniguruma/dist")
    );
    config.resolve.alias.set(
      "@shikijs/langs",
      path.resolve(__dirname, "node_modules/@shikijs/langs/dist")
    );
    config.resolve.alias.set(
      "@shikijs/themes",
      path.resolve(__dirname, "node_modules/@shikijs/themes/dist")
    );
    // Fix for mediainfo.js - force use CommonJS version instead of browser bundle
    // config.resolve.alias.set(
    //   "mediainfo.js",
    //   path.resolve(__dirname, "node_modules/mediainfo.js/dist/cjs/index.cjs")
    // );

    config.when(process.env.NODE_ENV === "development", (config) => {
      // devtool
      config.merge({
        devtool: "source-map",
        // devServer: {
        //   progress: false,
        //   port: 8000,
        //   headers: {
        //     "Access-Control-Allow-Origin": "*",
        //   },
        //   proxy: {
        //     "^/": {
        //       changeOrigin: true,
        //       target: process.env.VUE_APP_API,
        //     },
        //   },
        // },
      });
    });

    config.when(process.env.NODE_ENV === "production", (config) => {
      /*
      optimization in production mode only as unit testing is broken when
      splitChunks is configured
      */
      config.optimization.splitChunks({
        chunks: "all",
        maxSize: 250000,
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name(module) {
              const packageName = module.context.match(
                /[\\/]node_modules[\\/](.*?)([\\/]|$)/
              )[1];
              return `npm.${packageName.replace("@", "")}`;
            },
          },
        },
      });
      config.performance.hints(false);
    });

    config.module
      .rule("worker-loader")
      .test(/\.worker\.js$/)
      .use("worker-loader")
      .loader("worker-loader")
      .options({
        inline: true,
        fallback: false,
        name: "[name]:[hash:8].js",
      })
      .end();
  },

  transpileDependencies: [
    "vuetify",
    "vuex-persist",
    "sql-formatter",
    "vue-router",
    "mediainfo.js",
    "@shikijs",
    "shiki",
    // 改用正则匹配 pnpm 路径
    // /\/mediainfo\.js@[\d.]+\/node_modules\/mediainfo\.js/,
    // /mediainfo\.js\/dist\/cjs/,
    // /mediaInfoFactory\.cjs/,
  ],

  pluginOptions: {
    i18n: {
      locale: "en",
      fallbackLocale: "en",
      localeDir: "locales",
      enableInSFC: true,
    },
  },

  productionSourceMap: false,
  ...(process.env.NODE_ENV === "production"
    ? { css: { extract: { ignoreOrder: true } } }
    : {}),
};
