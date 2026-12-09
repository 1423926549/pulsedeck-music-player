import type { Playlist, Track } from '../types/music';

function makeCoverSvg(c1: string, c2: string, c3: string, id: string): string {
  return `<svg viewBox="0 0 120 120" class="w-full h-full block" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="cov_${id}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="55%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c3}"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" fill="url(#cov_${id})"/>
    <circle cx="92" cy="28" r="24" fill="#ffffff" fill-opacity="0.14"/>
    <circle cx="30" cy="96" r="32" fill="#000000" fill-opacity="0.18"/>
    <circle cx="60" cy="60" r="26" fill="none" stroke="#ffffff" stroke-opacity="0.38" stroke-width="2"/>
    <circle cx="60" cy="60" r="8" fill="#ffffff" fill-opacity="0.88"/>
  </svg>`;
}

export const STARTER_DEMO_TRACKS: Track[] = [
  {
    id: 'demo_1',
    title: '星海漫游 (Starlight Drift)',
    artist: '林屿 / Nova Echo',
    album: '夜航船 Log.01',
    duration: 214,
    format: 'DEMO',
    favorite: true,
    sourceId: 'demo',
    isDemo: true,
    addedAt: 1,
    coverSvg: makeCoverSvg('#312e81', '#7c3aed', '#0f172a', 'demo_1'),
    synth: { bpm: 92, notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 349.23] },
    lrcText: `[00:00.00]星海漫游 (Starlight Drift) - 林屿 / Nova Echo
[00:03.00]欢迎使用 PulseDeck 流光液态玻璃播放器
[00:08.00]你可以点击左上角导入本地 MP3 / FLAC / WAV 文件
[00:13.50]或直接把音乐文件夹拖拽到歌曲列表中
[00:19.00]流光背景与 3D 悬浮封面会随重低音实时呼吸
[00:25.00]Starlight drifting across the quiet bay
[00:31.00]远处的歌词柔焦退散 只留此刻清晰
[00:37.50]点击任意一行歌词 即可立刻跳转进度
[00:44.00]按 M 键可随时变身为桌面迷你悬浮窗`,
  },
  {
    id: 'demo_2',
    title: 'Cyber Pulse 2099',
    artist: 'Kaito Synth',
    album: 'Neon Grid',
    duration: 205,
    format: 'DEMO',
    favorite: false,
    sourceId: 'demo',
    isDemo: true,
    addedAt: 2,
    coverSvg: makeCoverSvg('#0e7490', '#2563eb', '#090d16', 'demo_2'),
    synth: { bpm: 112, notes: [196.0, 246.94, 293.66, 392.0, 493.88, 392.0, 293.66, 246.94] },
    lrcText: `[00:00.00]Cyber Pulse 2099 - Kaito Synth
[00:03.50]Sub-bass ignites across the neon skyline
[00:09.00]顶部可一键切换「暗黑工作站」皮肤
[00:15.00]查看双声道 L/R 实时 LED 电平表与柱状频谱
[00:21.50]Boost 60Hz in EQ for extra low-end energy
[00:28.00]Arpeggios climbing through the digital rain`,
  },
  {
    id: 'demo_3',
    title: '雨落玻璃窗',
    artist: '陈知微',
    album: '南方来信',
    duration: 242,
    format: 'DEMO',
    favorite: true,
    sourceId: 'demo',
    isDemo: true,
    addedAt: 3,
    coverSvg: makeCoverSvg('#064e3b', '#0d9488', '#0f172a', 'demo_3'),
    synth: { bpm: 78, notes: [246.94, 293.66, 369.99, 440.0, 369.99, 293.66, 220.0, 277.18] },
    lrcText: `[00:00.00]雨落玻璃窗 - 陈知微
[00:04.00]梅雨季的傍晚 街灯早早亮起
[00:10.00]雨滴敲打玻璃 像一段即兴前奏
[00:16.50]老吉他和弦在潮湿空气里蔓延
[00:23.00]已内置同名 .lrc 自动匹配与 5 段均衡器
[00:30.00]幸好音乐替记忆留住了温度`,
  },
];

export const STARTER_PLAYLISTS: Playlist[] = [
  { id: 'pl_coding', name: '深夜编码', trackIds: ['demo_1', 'demo_2'] },
  { id: 'pl_calm', name: '雨夜轻听', trackIds: ['demo_3'] },
];
