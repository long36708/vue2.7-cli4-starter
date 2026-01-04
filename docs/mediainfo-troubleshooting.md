# MediaInfo.js 使用问题排查与解决方案

## 问题描述

在使用 `mediainfo.js` 分析媒体文件时，上传文件后一直显示"正在分析文件..."，无法正常完成分析。

## 问题原因分析

### 1. 初始问题：读取整个文件导致阻塞

**原始错误代码：**
```javascript
async processFile(file) {
  // ...
  const fileSize = file.size;
  const fileBuffer = await this.readFileChunk(file);  // ❌ 一次性读取整个文件

  const result = await this.mediaInfoInstance.analyzeData(
    fileSize,
    (chunkSize, offset) => this.readChunk(file, chunkSize, offset)
  );
  // ...
}
```

**问题：**
- `readFileChunk` 将整个文件读入内存，大文件会导致长时间 loading
- `analyzeData` 已经通过回调函数分块读取，不需要预先读取整个文件
- `fileBuffer` 变量定义后从未使用

### 2. 回调函数参数顺序错误

**第一次尝试的错误：**
```javascript
await this.mediaInfoInstance.analyzeData(
  (size, offset) => this.readChunk(file, size, offset)  // ❌ 参数错误
);
```

**错误信息：**
```
chunkSize=NaN, offset=NaN
```

**原因：** `analyzeData` 期望的参数顺序不正确

### 3. 回调函数嵌套错误

**第二次尝试的错误：**
```javascript
await this.mediaInfoInstance.analyzeData(
  (fileSize, readChunkCallback) => {
    return readChunkCallback(
      fileSize,
      (chunkSize, chunkOffset) => this.readChunk(file, chunkSize, chunkOffset)
    );
  }
);
```

**错误信息：**
```
TypeError: readChunkCallback is not a function
```

**原因：** `analyzeData` 不接受嵌套回调

### 4. 返回类型错误

**第三次尝试的错误：**
```javascript
readChunk(file, size, offset) {
  return new Promise((resolve, reject) => {
    reader.onload = () => {
      resolve(reader.result);  // ❌ 返回 ArrayBuffer
    };
    reader.readAsArrayBuffer(slice);
  });
}
```

**原因：** 根据类型定义，`ReadChunkFunc` 应该返回 `Uint8Array`，而不是 `ArrayBuffer`

## 正确解决方案

### 1. 正确的 analyzeData 调用方式

```javascript
async processFile(file) {
  try {
    const fileSize = file.size;

    // ✅ 正确的调用方式
    const result = await this.mediaInfoInstance.analyzeData(
      file.size,  // 第一个参数：文件大小
      (chunkSize, chunkOffset) => {
        // 第二个参数：读取分块的回调函数
        return this.readChunk(file, chunkSize, chunkOffset);
      }
    );

    this.rawInfo = result;
    this.mediaInfo = parseMediaInfo(result);
  } catch (err) {
    this.error = `分析文件失败: ${err.message}`;
  } finally {
    this.loading = false;
  }
}
```

### 2. 正确的 readChunk 实现

```javascript
readChunk(file, size, offset) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const slice = file.slice(offset, offset + size);

    reader.onload = () => {
      // ✅ 返回 Uint8Array，不是 ArrayBuffer
      resolve(new Uint8Array(reader.result));
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(slice);
  });
}
```

## TypeScript 类型定义参考

```typescript
// analyzeData 方法签名
analyzeData(size: SizeArg, readChunk: ReadChunkFunc): Promise<ResultMap[TFormat]>;

// ReadChunkFunc 类型定义
type ReadChunkFunc = (size: number, offset: number) => Promise<Uint8Array> | Uint8Array;

// SizeArg 类型定义
type SizeArg = (() => Promise<number> | number) | number;
```

## 关键要点

1. **不要预先读取整个文件** - `analyzeData` 会通过回调函数分块读取
2. **参数顺序：先 size，再回调** - `analyzeData(fileSize, callback)`
3. **回调函数参数顺序：先 size，再 offset** - `(size, offset) => { ... }`
4. **返回类型必须是 Uint8Array** - 使用 `new Uint8Array(arrayBuffer)` 转换
5. **配置 locateFile 确保 wasm 文件可访问** - 避免初始化失败

## 完整代码示例

```javascript
import MediaInfo from "mediainfo.js";

export default {
  data() {
    return {
      mediaInfoInstance: null,
      loading: false,
      error: null,
      mediaInfo: null,
    };
  },
  async mounted() {
    try {
      this.mediaInfoInstance = await MediaInfo({
        format: "JSON",
        locateFile: () => `/MediaInfoModule.wasm`,
      });
    } catch (err) {
      this.error = "无法初始化 MediaInfo";
    }
  },
  methods: {
    async processFile(file) {
      if (!this.mediaInfoInstance) return;

      this.loading = true;
      this.error = null;

      try {
        const result = await this.mediaInfoInstance.analyzeData(
          file.size,
          (chunkSize, chunkOffset) => this.readChunk(file, chunkSize, chunkOffset)
        );
        this.mediaInfo = this.parseMediaInfo(result);
      } catch (err) {
        this.error = `分析失败: ${err.message}`;
      } finally {
        this.loading = false;
      }
    },
    readChunk(file, size, offset) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        const slice = file.slice(offset, offset + size);
        reader.onload = () => resolve(new Uint8Array(reader.result));
        reader.onerror = reject;
        reader.readAsArrayBuffer(slice);
      });
    },
  },
  beforeUnmount() {
    if (this.mediaInfoInstance) {
      this.mediaInfoInstance.close();
    }
  },
};
```

## 相关文件

- `src/views/MediaInfoView.vue` - 主组件
- `src/utils/mediaInfo.js` - 工具函数（格式化、解析）
- `public/MediaInfoModule.wasm` - WebAssembly 模块文件

## 参考资料

- [mediainfo.js GitHub](https://github.com/buzz/mediainfo.js)
- [mediainfo.js TypeScript 类型定义](node_modules/mediainfo.js/dist/MediaInfo.d.ts)
