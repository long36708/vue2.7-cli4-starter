<template>
  <div class="media-info-container">
    <div class="header">
      <h1>MediaInfo.js 示例</h1>
      <p class="subtitle">使用 MediaInfo.js 获取媒体文件信息</p>
    </div>

    <div class="upload-section">
      <div
        class="upload-area"
        :class="{ 'drag-over': isDragOver }"
        @dragover.prevent="isDragOver = true"
        @dragleave.prevent="isDragOver = false"
        @drop.prevent="handleDrop"
      >
        <input
          ref="fileInput"
          type="file"
          accept="video/*,audio/*"
          @change="handleFileSelect"
          style="display: none"
        />
        <div class="upload-icon">📁</div>
        <p>点击或拖拽媒体文件到这里</p>
        <p class="hint">支持视频和音频文件</p>
        <button class="upload-btn" @click="selectFile">选择文件</button>
      </div>
    </div>

    <div v-if="currentFile" class="file-info">
      <h3>当前文件</h3>
      <p><strong>文件名:</strong> {{ currentFile.name }}</p>
      <p><strong>文件大小:</strong> {{ formatFileSize(currentFile.size) }}</p>
      <p><strong>文件类型:</strong> {{ currentFile.type || "未知" }}</p>
    </div>

    <div v-if="loading" class="loading">
      <div class="spinner"></div>
      <p>正在分析文件...</p>
    </div>

    <div v-if="error" class="error">
      <p>❌ {{ error }}</p>
    </div>

    <div v-if="mediaInfo" class="media-info">
      <h3>媒体信息</h3>

      <div class="info-section">
        <h4>常规信息</h4>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">格式:</span>
            <span class="value">{{ mediaInfo.format || "-" }}</span>
          </div>
          <div class="info-item">
            <span class="label">时长:</span>
            <span class="value">{{ formatDuration(mediaInfo.duration) }}</span>
          </div>
          <div class="info-item">
            <span class="label">比特率:</span>
            <span class="value">{{
              mediaInfo.bitrate ? formatBitrate(mediaInfo.bitrate) : "-"
            }}</span>
          </div>
          <div class="info-item">
            <span class="label">整体大小:</span>
            <span class="value">{{
              mediaInfo.fileSize ? formatFileSize(mediaInfo.fileSize) : "-"
            }}</span>
          </div>
        </div>
      </div>

      <div v-if="mediaInfo.video" class="info-section">
        <h4>视频信息</h4>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">编码:</span>
            <span class="value">{{ mediaInfo.video.codec || "-" }}</span>
          </div>
          <div class="info-item">
            <span class="label">分辨率:</span>
            <span class="value">{{
              mediaInfo.video.width && mediaInfo.video.height
                ? `${mediaInfo.video.width}x${mediaInfo.video.height}`
                : "-"
            }}</span>
          </div>
          <div class="info-item">
            <span class="label">帧率:</span>
            <span class="value">{{
              mediaInfo.video.frameRate
                ? `${mediaInfo.video.frameRate} fps`
                : "-"
            }}</span>
          </div>
          <div class="info-item">
            <span class="label">比特率:</span>
            <span class="value">{{
              mediaInfo.video.bitrate
                ? formatBitrate(mediaInfo.video.bitrate)
                : "-"
            }}</span>
          </div>
          <div class="info-item">
            <span class="label">宽高比:</span>
            <span class="value">{{ mediaInfo.video.aspectRatio || "-" }}</span>
          </div>
        </div>
      </div>

      <div v-if="mediaInfo.audio" class="info-section">
        <h4>音频信息</h4>
        <div class="info-grid">
          <div class="info-item">
            <span class="label">编码:</span>
            <span class="value">{{ mediaInfo.audio.codec || "-" }}</span>
          </div>
          <div class="info-item">
            <span class="label">采样率:</span>
            <span class="value">{{
              mediaInfo.audio.sampleRate
                ? `${mediaInfo.audio.sampleRate} Hz`
                : "-"
            }}</span>
          </div>
          <div class="info-item">
            <span class="label">声道:</span>
            <span class="value">{{ mediaInfo.audio.channels || "-" }}</span>
          </div>
          <div class="info-item">
            <span class="label">比特率:</span>
            <span class="value">{{
              mediaInfo.audio.bitrate
                ? formatBitrate(mediaInfo.audio.bitrate)
                : "-"
            }}</span>
          </div>
        </div>
      </div>

      <div v-if="rawInfo" class="raw-info-section">
        <h4>原始信息 (JSON)</h4>
        <button class="toggle-btn" @click="showRawInfo = !showRawInfo">
          {{ showRawInfo ? "隐藏" : "显示" }}
        </button>
        <!--        <pre v-if="showRawInfo" class="raw-info">{{-->
        <!--          JSON.stringify(rawInfo, null, 2)-->
        <!--        }}</pre>-->
        <div v-if="showRawInfo" v-html="html"></div>
      </div>
    </div>
  </div>
</template>

<script>
// const MediaInfo = require('mediainfo.js')
import MediaInfo from "mediainfo.js";
import {
  formatBitrate,
  formatDuration,
  formatFileSize,
  parseMediaInfo,
} from "@/utils/mediaInfo";
// 直接导入主题和语言模块，只会打包你引入的内容
import nord from "@shikijs/themes/nord";
// `shiki/core` 不包含任何主题、语言或 wasm 二进制
import { createHighlighterCore } from "shiki/core";
import { createOnigurumaEngine } from "shiki/engine/oniguruma";

export default {
  name: "MediaInfoView",
  data() {
    return {
      isDragOver: false,
      currentFile: null,
      loading: false,
      error: null,
      mediaInfo: null,
      rawInfo: null,
      showRawInfo: false,
      mediaInfoInstance: null,
      html: "",
    };
  },
  async mounted() {
    console.log("=== MediaInfo 组件挂载 ===");
    console.log("MediaInfo 库:", MediaInfo);
    try {
      console.log("开始初始化 MediaInfo 实例...");
      // this.mediaInfoInstance = await window.MediaInfo.default({
      this.mediaInfoInstance = await MediaInfo({
        format: "object",
        locateFile: (file) => {
          console.log("定位 wasm 文件:", file);
          return `/MediaInfoModule.wasm`;
        },
      });
      console.log("MediaInfo 实例初始化成功:", this.mediaInfoInstance);
    } catch (err) {
      console.error("初始化 MediaInfo 失败:", err);
      this.error = "无法初始化 MediaInfo，请确保浏览器支持 WebAssembly";
    }
  },
  methods: {
    formatBitrate,
    formatDuration,
    formatFileSize,
    selectFile() {
      this.$refs.fileInput.click();
    },
    handleFileSelect(event) {
      const file = event.target.files[0];
      if (file) {
        this.processFile(file);
      }
    },
    handleDrop(event) {
      this.isDragOver = false;
      const file = event.dataTransfer.files[0];
      if (file) {
        this.processFile(file);
      }
    },
    async processFile(file) {
      console.log("=== 开始处理文件 ===");
      console.log("文件信息:", {
        name: file.name,
        size: file.size,
        type: file.type,
      });

      if (!this.mediaInfoInstance) {
        console.error("MediaInfo 实例不存在:", this.mediaInfoInstance);
        this.error = "MediaInfo 未正确初始化";
        return;
      }

      console.log("MediaInfo 实例存在,开始处理...");
      this.currentFile = file;
      this.loading = true;
      this.error = null;
      this.mediaInfo = null;
      this.rawInfo = null;

      try {
        // 使用 analyzeData 的正确方式
        // analyzeData 接收一个回调函数，该函数接收两个参数: (fileSize, readChunkCallback)
        // readChunkCallback 接收两个参数: (chunkSize, chunkOffset) 并返回 Promise<ArrayBuffer>
        console.log("调用 analyzeData 方法...");
        const result = await this.mediaInfoInstance.analyzeData(
          file.size,
          (chunkSize, chunkOffset) => {
            console.log(
              `读取分块: chunkSize=${chunkSize}, chunkOffset=${chunkOffset}`
            );
            return this.readChunk(file, chunkSize, chunkOffset);
          }
        );

        console.log("analyzeData 完成,结果:", result);
        this.rawInfo = result;
        this.mediaInfo = parseMediaInfo(result);
        console.log("解析后的媒体信息:", this.mediaInfo);
      } catch (err) {
        console.error("分析文件失败:", err);
        this.error = `分析文件失败: ${err.message}`;
      } finally {
        console.log("设置 loading = false");
        this.loading = false;
        this.getRawInfoHtml();
        console.log("=== 文件处理完成 ===");
      }
    },
    readChunk(file, size, offset) {
      console.log(`readChunk 被调用: size=${size}, offset=${offset}`);
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        const slice = file.slice(offset, offset + size);

        reader.onload = () => {
          console.log(
            `读取分块成功: offset=${offset}, size=${reader.result.byteLength}`
          );
          // MediaInfo 需要 Uint8Array，不是 ArrayBuffer
          resolve(new Uint8Array(reader.result));
        };
        reader.onerror = (err) => {
          console.error("读取分块失败:", err);
          reject(err);
        };
        reader.readAsArrayBuffer(slice);
      });
    },
    async getRawInfoHtml() {
      const highlighter = await createHighlighterCore({
        themes: [
          // 需要传入导入的模块，而不是字符串
          nord,
        ],
        langs: [
          import("@shikijs/langs/json"),
          // shiki 会尝试使用模块的默认导出
          // () => import("@shikijs/langs/json"),
        ],
        // `shiki/wasm` 包含内嵌为 base64 字符串的 wasm 二进制
        engine: createOnigurumaEngine(import("shiki/wasm")),
      });
      const html = await highlighter.codeToHtml(
        JSON.stringify(this.rawInfo, null, 2),
        {
          lang: "json",
          theme: "nord",
        }
      );

      this.html = html;
    },
  },
  beforeUnmount() {
    if (this.mediaInfoInstance) {
      this.mediaInfoInstance.close();
    }
  },
};
</script>

<style scoped>
.media-info-container {
  max-width: 800px;
  margin: 0 auto;
  padding: 40px 20px;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
}

.header {
  text-align: center;
  margin-bottom: 40px;
}

.header h1 {
  color: #333;
  margin-bottom: 10px;
}

.subtitle {
  color: #666;
  margin: 0;
}

.upload-section {
  margin-bottom: 30px;
}

.upload-area {
  border: 3px dashed #ddd;
  border-radius: 12px;
  padding: 60px 20px;
  text-align: center;
  background-color: #fafafa;
  transition: all 0.3s ease;
  cursor: pointer;
}

.upload-area:hover,
.upload-area.drag-over {
  border-color: #42b983;
  background-color: #f0f9f5;
}

.upload-icon {
  font-size: 48px;
  margin-bottom: 20px;
}

.upload-area p {
  margin: 10px 0;
  color: #666;
}

.hint {
  font-size: 14px;
  color: #999;
}

.upload-btn {
  margin-top: 20px;
  padding: 12px 30px;
  background-color: #42b983;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.upload-btn:hover {
  background-color: #3aa876;
}

.file-info {
  background-color: #f8f9fa;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 30px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.file-info h3 {
  margin-top: 0;
  color: #333;
  border-bottom: 2px solid #42b983;
  padding-bottom: 10px;
}

.file-info p {
  margin: 8px 0;
  color: #555;
}

.loading {
  text-align: center;
  padding: 40px;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #42b983;
  border-radius: 50%;
  margin: 0 auto 20px;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.error {
  background-color: #fee;
  border: 1px solid #fcc;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 30px;
  color: #c33;
}

.media-info {
  background-color: #fff;
  border-radius: 12px;
  padding: 30px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.media-info h3 {
  margin-top: 0;
  color: #333;
  border-bottom: 2px solid #42b983;
  padding-bottom: 15px;
}

.info-section {
  margin-bottom: 30px;
}

.info-section h4 {
  color: #42b983;
  margin-bottom: 15px;
  font-size: 18px;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
}

.info-item {
  background-color: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
}

.info-item .label {
  font-size: 13px;
  color: #666;
  margin-bottom: 5px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-item .value {
  font-size: 16px;
  color: #333;
  font-weight: 500;
}

.raw-info-section {
  margin-top: 30px;
}

.raw-info-section h4 {
  color: #42b983;
  margin-bottom: 15px;
}

.toggle-btn {
  padding: 8px 20px;
  background-color: #6c757d;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.3s;
}

.toggle-btn:hover {
  background-color: #5a6268;
}

.raw-info {
  background-color: #2d2d2d;
  color: #f8f8f2;
  padding: 20px;
  border-radius: 8px;
  overflow-x: auto;
  font-size: 13px;
  line-height: 1.5;
  max-height: 400px;
  overflow-y: auto;
}
</style>
