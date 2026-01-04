const path = require("node:path");
process.env.VUE_APP_VERSION = require("./package.json").version;
module.exports = {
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
    config.module.rule("js").exclude.add(/\.worker\.js$/);

    config.resolve.modules.add(path.resolve(__dirname, "src"), "node_modules");

    config.resolve.alias.set("@src", path.resolve(__dirname, "src"));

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
