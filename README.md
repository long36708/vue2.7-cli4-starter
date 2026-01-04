# vue2-demo

## Project setup
```
npm install
```

### Compiles and hot-reloads for development
```
npm run serve
```

### Compiles and minifies for production
```
npm run build
```

### Lints and fixes files
```
npm run lint
```

### Customize configuration
See [Configuration Reference](https://cli.vuejs.org/config/).


别名强制指向 CommonJS 版本（避免 import.meta.url 问题）
exclude 规则排除了除 mediainfo.js 之外的所有 node_modules
transpileDependencies 确保 mediainfo.js 被转译（处理 ?? 运算符）
