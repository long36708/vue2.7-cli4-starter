/**
 * 格式化文件大小
 * @param {number} bytes - 文件大小（字节）
 * @returns {string} 格式化后的文件大小
 */
export function formatFileSize(bytes) {
  if (!bytes) return "-";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(2)} ${units[unitIndex]}`;
}

/**
 * 格式化时长
 * @param {number} ms - 时长（毫秒）
 * @returns {string} 格式化后的时长
 */
export function formatDuration(ms) {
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
}

/**
 * 格式化比特率
 * @param {number} bps - 比特率（比特/秒）
 * @returns {string} 格式化后的比特率
 */
export function formatBitrate(bps) {
  if (!bps) return "-";
  const kbps = bps / 1000;
  const mbps = kbps / 1000;

  if (mbps >= 1) {
    return `${mbps.toFixed(2)} Mbps`;
  }
  return `${kbps.toFixed(2)} Kbps`;
}

/**
 * 解析 MediaInfo 原始数据
 * @param {object} rawData - MediaInfo 返回的原始数据
 * @returns {object} 解析后的媒体信息
 */
export function parseMediaInfo(rawData) {
  const track = rawData.media?.track || [];
  const generalTrack = track.find((t) => t["@type"] === "General");
  const videoTrack = track.find((t) => t["@type"] === "Video");
  const audioTrack = track.find((t) => t["@type"] === "Audio");

  // Duration 是秒，需要转换为毫秒
  const duration = generalTrack?.Duration ? parseFloat(generalTrack.Duration) * 1000 : 0;

  return {
    format: generalTrack?.Format || generalTrack?.Format_String,
    duration: duration,
    bitrate: generalTrack?.BitRate ? parseInt(generalTrack.BitRate) : 0,
    fileSize: generalTrack?.FileSize ? parseInt(generalTrack.FileSize) : undefined,
    video: videoTrack
      ? {
          codec:
            videoTrack.CodecID ||
            videoTrack.Format ||
            videoTrack.Format_String,
          width: videoTrack.Width ? parseInt(videoTrack.Width) : undefined,
          height: videoTrack.Height ? parseInt(videoTrack.Height) : undefined,
          frameRate: videoTrack.FrameRate ? parseFloat(videoTrack.FrameRate) : undefined,
          bitrate: videoTrack.BitRate ? parseInt(videoTrack.BitRate) : undefined,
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
          sampleRate: audioTrack.SamplingRate ? parseInt(audioTrack.SamplingRate) : undefined,
          channels: audioTrack.Channels ? parseInt(audioTrack.Channels) : undefined,
          bitrate: audioTrack.BitRate ? parseInt(audioTrack.BitRate) : undefined,
        }
      : null,
  };
}
