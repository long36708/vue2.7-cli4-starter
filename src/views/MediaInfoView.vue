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
        <pre v-if="showRawInfo" class="raw-info">{{
          JSON.stringify(rawInfo, null, 2)
        }}</pre>
      </div>
    </div>
  </div>
</template>

<script>
// const MediaInfo = require('mediainfo.js')
import MediaInfo from "mediainfo.js";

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
    };
  },
  async mounted() {
    try {
      this.mediaInfoInstance = await MediaInfo({
        format: "JSON",
        locateFile: (file) => {
          return `/MediaInfoModule.wasm`;
        },
      });
    } catch (err) {
      console.error("初始化 MediaInfo 失败:", err);
      this.error = "无法初始化 MediaInfo，请确保浏览器支持 WebAssembly";
    }
  },
  methods: {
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
      if (!this.mediaInfoInstance) {
        this.error = "MediaInfo 未正确初始化";
        return;
      }

      this.currentFile = file;
      this.loading = true;
      this.error = null;
      this.mediaInfo = null;
      this.rawInfo = null;

      try {
        const fileSize = file.size;
        const fileBuffer = await this.readFileChunk(file);

        const result = await this.mediaInfoInstance.analyzeData(
          fileSize,
          (chunkSize, offset) => this.readChunk(file, chunkSize, offset)
        );

        this.rawInfo = result;
        this.mediaInfo = this.parseMediaInfo(result);
      } catch (err) {
        console.error("分析文件失败:", err);
        this.error = `分析文件失败: ${err.message}`;
      } finally {
        this.loading = false;
      }
    },
    readFileChunk(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      });
    },
    readChunk(file, chunkSize, offset) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        const slice = file.slice(offset, offset + chunkSize);

        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsArrayBuffer(slice);
      });
    },
    parseMediaInfo(rawData) {
      const track = rawData.track || [];
      const generalTrack = track.find((t) => t["@type"] === "General");
      const videoTrack = track.find((t) => t["@type"] === "Video");
      const audioTrack = track.find((t) => t["@type"] === "Audio");

      return {
        format: generalTrack?.Format || generalTrack?.Format_String,
        duration: generalTrack?.Duration || 0,
        bitrate: generalTrack?.BitRate || 0,
        fileSize: generalTrack?.FileSize,
        video: videoTrack
          ? {
              codec:
                videoTrack.CodecID ||
                videoTrack.Format ||
                videoTrack.Format_String,
              width: videoTrack.Width,
              height: videoTrack.Height,
              frameRate: videoTrack.FrameRate,
              bitrate: videoTrack.BitRate,
              aspectRatio:
                videoTrack.DisplayAspectRatio || videoTrack.PixelAspectRatio,
            }
          : null,
        audio: audioTrack
          ? {
              codec:
                audioTrack.CodecID ||
                audioTrack.Format ||
                audioTrack.Format_String,
              sampleRate: audioTrack.SamplingRate,
              channels: audioTrack.Channel_s_ || audioTrack.Channels,
              bitrate: audioTrack.BitRate,
            }
          : null,
      };
    },
    formatFileSize(bytes) {
      if (!bytes) return "-";
      const units = ["B", "KB", "MB", "GB"];
      let size = bytes;
      let unitIndex = 0;

      while (size >= 1024 && unitIndex < units.length - 1) {
        size /= 1024;
        unitIndex++;
      }

      return `${size.toFixed(2)} ${units[unitIndex]}`;
    },
    formatDuration(ms) {
      if (!ms) return "-";
      const seconds = ms / 1000;
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      const secs = Math.floor(seconds % 60);

      if (hours > 0) {
        return `${hours}:${String(minutes).padStart(2, "0")}:${String(
          secs
        ).padStart(2, "0")}`;
      }
      return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(
        2,
        "0"
      )}`;
    },
    formatBitrate(bps) {
      if (!bps) return "-";
      const kbps = bps / 1000;
      const mbps = kbps / 1000;

      if (mbps >= 1) {
        return `${mbps.toFixed(2)} Mbps`;
      }
      return `${kbps.toFixed(2)} Kbps`;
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
