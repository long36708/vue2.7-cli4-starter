const prodPlugin = [];
// 如果是生产环境，则自动清理掉打印的日志，但保留error 与 warn
if (process.env.NODE_ENV === "production") {
  prodPlugin.push([
    "transform-remove-console",
    {
      exclude: ["error", "warn"],
    },
  ]);
}

module.exports = {
  presets: [
    "@vue/cli-plugin-babel/preset",
    // [
    //   "@babel/preset-env",
    //   {
    //     targets: "> 0.2%, not dead",
    //     useBuiltIns: "usage",
    //     corejs: "3",
    //     modules: false,
    //   },
    // ],
  ],
  plugins: [
    "@babel/plugin-transform-optional-chaining",
    "@babel/plugin-transform-nullish-coalescing-operator",
    ...prodPlugin,
  ],
};
