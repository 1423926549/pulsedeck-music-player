import React, { useEffect, useRef, useState } from 'react';
import { QrCode, RefreshCw, Server, X } from 'lucide-react';
import type { NeteaseAccount, NeteaseConfig } from '../types/music';

interface NeteaseAuthModalProps {
  open: boolean;
  initialTab?: 'qr' | 'settings';
  onClose: () => void;
  onLoginSuccess: (account: NeteaseAccount) => void;
  onConfigSaved: (msg: string) => void;
}

export const NeteaseAuthModal: React.FC<NeteaseAuthModalProps> = ({
  open,
  initialTab = 'qr',
  onClose,
  onLoginSuccess,
  onConfigSaved,
}) => {
  const [tab, setTab] = useState<'qr' | 'settings'>(initialTab);
  const [qrimg, setQrimg] = useState('');
  const [unikey, setUnikey] = useState('');
  const [statusText, setStatusText] = useState('正在生成二维码...');
  const [expired, setExpired] = useState(false);

  const [mode, setMode] = useState<'builtin' | 'custom'>('builtin');
  const [customUrl, setCustomUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const pollTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  const onLoginSuccessRef = useRef(onLoginSuccess);
  onCloseRef.current = onClose;
  onLoginSuccessRef.current = onLoginSuccess;

  const isBridgeReady = () =>
    typeof window.electronAPI?.neteaseCreateQrLogin === 'function' &&
    typeof window.electronAPI?.neteaseGetConfig === 'function';

  const clearPoll = () => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  };

  const startQrFlow = async () => {
    clearPoll();
    setExpired(false);
    setQrimg('');
    if (!isBridgeReady()) {
      setStatusText('检测到后台接口未更新，请完全退出并重启应用后登录');
      setExpired(true);
      return;
    }
    setStatusText('正在生成二维码...');
    try {
      const session = await window.electronAPI?.neteaseCreateQrLogin?.();
      if (!session) {
        setStatusText('二维码获取失败，请检查网络或接口设置');
        setExpired(true);
        return;
      }
      setUnikey(session.unikey);
      setQrimg(session.qrimg);
      setStatusText('请使用网易云音乐 App 扫码登录');
    } catch {
      setStatusText('二维码获取失败，请检查网络或接口设置');
      setExpired(true);
    }
  };

  useEffect(() => {
    if (!open) {
      clearPoll();
      return;
    }
    setTab(initialTab);
    if (typeof window.electronAPI?.neteaseGetConfig === 'function') {
      void window.electronAPI
        .neteaseGetConfig()
        .then((cfg) => {
          if (cfg) {
            setMode(cfg.mode);
            setCustomUrl(cfg.customApiBaseUrl);
          }
        })
        .catch(() => null);
    }
    if (initialTab === 'qr') {
      void startQrFlow();
    }
    return () => clearPoll();
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || tab !== 'qr' || !unikey || expired) {
      clearPoll();
      return;
    }
    pollTimerRef.current = window.setInterval(async () => {
      try {
        if (typeof window.electronAPI?.neteaseCheckQrLogin !== 'function') return;
        const res = await window.electronAPI.neteaseCheckQrLogin(unikey);
        if (!res) return;
        if (res.code === 800) {
          setExpired(true);
          setStatusText('二维码已过期，请点击刷新');
          clearPoll();
        } else if (res.code === 801) {
          setStatusText('等待网易云音乐 App 扫码...');
        } else if (res.code === 802) {
          setStatusText('扫码成功，请在手机上点击确认登录');
        } else if (res.code === 803) {
          clearPoll();
          if (res.account) {
            onLoginSuccessRef.current(res.account);
          } else if (typeof window.electronAPI?.neteaseGetAccount === 'function') {
            const acc = await window.electronAPI.neteaseGetAccount().catch(() => null);
            if (acc) onLoginSuccessRef.current(acc);
          }
          onCloseRef.current();
        }
      } catch {
        // ignore transient poll error
      }
    }, 2000);
    return () => clearPoll();
  }, [open, tab, unikey, expired]);

  if (!open) return null;

  const handleSaveConfig = async () => {
    if (typeof window.electronAPI?.neteaseSetConfig !== 'function') {
      onConfigSaved('后台接口未更新，请完全退出并重启应用');
      return;
    }
    setSaving(true);
    try {
      const cfg: NeteaseConfig = {
        mode,
        customApiBaseUrl: customUrl.trim(),
      };
      await window.electronAPI.neteaseSetConfig(cfg);
      onConfigSaved(mode === 'builtin' ? '已切换为内置网易云引擎' : '已保存自定义 API 地址');
      if (tab === 'settings') onClose();
    } catch {
      onConfigSaved('保存接口设置失败，请重试');
    } finally {
      setSaving(false);
    }
  };

  const tabIdx = tab === 'qr' ? 0 : 1;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="droplet-pop liquid-surface w-full max-w-sm rounded-2xl border p-border p-surface p-4 space-y-4"
      >
        <div className="flex items-center justify-between">
          <span className="font-semibold text-sm">网易云音乐</span>
          <button
            type="button"
            onClick={onClose}
            className="jelly-btn p-muted p-1 rounded-lg p-hover cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sliding Liquid 2-Tab Capsule */}
        <div className="relative grid grid-cols-2 p-1 rounded-xl p-content border p-border text-xs">
          <div
            style={{ transform: `translateX(${tabIdx * 100}%)` }}
            className="liquid-pill-indicator absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/2)] rounded-lg pointer-events-none"
          />
          <button
            type="button"
            onClick={() => {
              setTab('qr');
              if (!qrimg) void startQrFlow();
            }}
            className={`relative z-10 py-1.5 rounded-lg font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'qr' ? 'text-slate-950 font-semibold' : 'p-muted hover:text-[var(--p-fg)]'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>扫码登录</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`relative z-10 py-1.5 rounded-lg font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
              tab === 'settings' ? 'text-slate-950 font-semibold' : 'p-muted hover:text-[var(--p-fg)]'
            }`}
          >
            <Server className="w-3.5 h-3.5" />
            <span>接口设置</span>
          </button>
        </div>

        {tab === 'qr' ? (
          <div className="droplet-pop flex flex-col items-center gap-3 py-2">
            <div className="w-44 h-44 rounded-2xl bg-white p-2.5 flex items-center justify-center relative overflow-hidden shadow-lg">
              {qrimg ? (
                <img src={qrimg} alt="网易云登录二维码" className="w-full h-full object-contain" />
              ) : (
                <div className="text-xs text-slate-500">加载中...</div>
              )}
              {expired && (
                <button
                  type="button"
                  onClick={() => void startQrFlow()}
                  className="absolute inset-0 bg-slate-950/75 text-white flex flex-col items-center justify-center gap-1.5 text-xs cursor-pointer"
                >
                  <RefreshCw className="w-5 h-5" />
                  <span>点击刷新二维码</span>
                </button>
              )}
            </div>
            <div className="text-xs p-muted text-center">{statusText}</div>
          </div>
        ) : (
          <div className="droplet-pop space-y-3 text-xs">
            <div className="space-y-2">
              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border p-border p-content cursor-pointer">
                <input
                  type="radio"
                  name="ncmMode"
                  checked={mode === 'builtin'}
                  onChange={() => setMode('builtin')}
                  className="mt-0.5 accent-[var(--p-accent)]"
                />
                <div>
                  <div className="font-medium">内置网易云引擎（推荐）</div>
                  <div className="p-muted mt-0.5">无需部署后端，开箱即用。</div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border p-border p-content cursor-pointer">
                <input
                  type="radio"
                  name="ncmMode"
                  checked={mode === 'custom'}
                  onChange={() => setMode('custom')}
                  className="mt-0.5 accent-[var(--p-accent)]"
                />
                <div className="flex-1 min-w-0">
                  <div className="font-medium">自定义 API 服务地址</div>
                  <div className="p-muted mt-0.5">连接自建 NeteaseCloudMusicApi 服务。</div>
                </div>
              </label>
            </div>

            {mode === 'custom' && (
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="http://localhost:3000"
                className="w-full px-3 py-2 rounded-xl border p-border p-content text-xs outline-none"
              />
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="jelly-btn px-3 py-1.5 rounded-lg p-muted p-hover cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                disabled={saving || (mode === 'custom' && !customUrl.trim())}
                onClick={() => void handleSaveConfig()}
                className="jelly-btn px-3.5 py-1.5 rounded-lg p-accent-bg font-medium disabled:opacity-40 cursor-pointer"
              >
                保存设置
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
