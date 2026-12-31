import { useEffect, useState, type ReactNode } from "react";
import Reveal from "../components/Reveal";
import BounceText, { FlowerMark } from "../components/BounceText";
import { useLang } from "../i18n";
import { RELEASES_URL, REPO_URL } from "../links";

const OWNER_REPO = REPO_URL.replace("https://github.com/", "");
const API_URL = `https://api.github.com/repos/${OWNER_REPO}/releases/latest`;

interface Asset {
  name: string;
  github: string
  url: string;
  size: number;
}

interface ReleaseInfo {
  tag: string;
  date: string;
  assets: Asset[];
}

type PlatformKey = "macos-arm" | "macos-intel" | "windows" | "linux";

// 每平台只展示首选安装包格式：macOS 只留 dmg、Linux 只留 deb，
// zip/AppImage 仅作备用分发，避免下载卡片堆砌平行链接
const PLATFORM_EXT: Record<PlatformKey, string[]> = {
  "macos-arm": [".dmg"],
  "macos-intel": [".dmg"],
  windows: [".exe", ".msi"],
  linux: [".deb"],
};

function classify(assetName: string): PlatformKey | null {
  const n = assetName.toLowerCase();
  // electron-builder 的伴随产物（增量更新块映射、自动更新元数据）不是安装包，不显示，
  // 否则每个平台会多出一串 .blockmap 长文件名下载按钮
  if (n.endsWith(".blockmap") || n.endsWith(".yml") || n.endsWith(".yaml")) return null;
  if (n.endsWith(".dmg") || n.includes("mac") || n.includes("darwin")) {
    if (n.includes("arm") || n.includes("aarch64") || n.includes("silicon")) return "macos-arm";
    return "macos-intel";
  }
  if (n.endsWith(".exe") || n.endsWith(".msi") || n.includes("win")) return "windows";
  if (n.endsWith(".appimage") || n.endsWith(".deb") || n.endsWith(".rpm") || n.includes("linux"))
    return "linux";
  return null;
}

function formatSize(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function shortLabel(name: string) {
  const n = name.toLowerCase();
  if (n.endsWith(".appimage")) return "AppImage";
  if (n.endsWith(".deb")) return "DEB";
  if (n.endsWith(".rpm")) return "rpm";
  if (n.endsWith(".dmg")) return "DMG";
  if (n.endsWith(".exe")) return "EXE";
  if (n.endsWith(".msi")) return "MSI";
  return name;
}

export default function Download() {
  const { t, lang } = useLang();
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "empty">("loading");

  useEffect(() => {
    let cancelled = false;
    const local = location.hostname === "anime2real.cn"
    const manifest = "/mascot/release.json"
    const sources = local
      ? [manifest]
      : ["https://anime2real.cn" + manifest, API_URL]
    async function load() {
      for (const url of sources) {
        if (cancelled) return
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(6000) })
          if (!response.ok) continue
          const data = await response.json()
          const assets: Asset[] = []
          for (const file of data.assets) {
            if (!classify(file.name) || !/^[a-zA-Z0-9_.-]+$/.test(file.name)) continue
            const github = REPO_URL + "/releases/download/" + data.tag_name + "/" + file.name
            if (file.browser_download_url !== github) continue
            const mirror = "https://download.anime2real.cn/chobits/updates/" + file.name
            assets.push({ name: file.name, size: file.size, github,
              url: file.mirror === mirror ? mirror : github })
          }
          if (cancelled) return
          if (!assets.length) continue
          setRelease({tag: data.tag_name, date: data.published_at.slice(0, 10), assets})
          setState("ready")
          return
        } catch {
          // GitHub Pages can still use the public API during a portal outage.
        }
      }
      if (!cancelled) setState("empty")
    }
    void load()
    return () => { cancelled = true }
  }, [])

  const fast = { zh: "高速下载", ja: "高速", en: "Fast" }[lang]
  const alternate = { zh: "GitHub 备用下载", ja: "GitHub から入手", en: "Download via GitHub" }[lang]

  const assetsFor = (key: PlatformKey) => {
    const all = release?.assets.filter((a) => classify(a.name) === key) ?? [];
    const preferred = all.filter((a) =>
      PLATFORM_EXT[key].some((ext) => a.name.toLowerCase().endsWith(ext))
    );
    // 首选格式缺席时回退到平台全部资产，避免卡片意外空白
    return preferred.length > 0 ? preferred : all;
  };

  const platforms: {
    key: PlatformKey;
    label: string;
    sub: string;
    icon: ReactNode;
  }[] = [
    {
      key: "macos-arm",
      label: t.download.cards[0].label,
      sub: t.download.cards[0].sub,
      icon: (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden>
          <path d="M17.05 12.54c-.03-2.89 2.36-4.27 2.47-4.34-1.35-1.97-3.44-2.24-4.18-2.27-1.78-.18-3.47 1.05-4.37 1.05-.9 0-2.29-1.02-3.77-1-1.94.03-3.72 1.13-4.72 2.86-2.01 3.49-.51 8.66 1.45 11.5.96 1.39 2.1 2.95 3.6 2.89 1.45-.06 2-.93 3.75-.93s2.25.93 3.78.9c1.56-.03 2.55-1.41 3.5-2.8 1.1-1.61 1.55-3.17 1.58-3.25-.04-.02-3.03-1.16-3.09-4.61ZM14.16 4.06c.8-.97 1.34-2.32 1.19-3.66-1.15.05-2.55.77-3.38 1.73-.74.86-1.39 2.23-1.22 3.55 1.29.1 2.6-.65 3.41-1.62Z" />
        </svg>
      ),
    },
    {
      key: "macos-intel",
      label: t.download.cards[1].label,
      sub: t.download.cards[1].sub,
      icon: (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden>
          <path d="M17.05 12.54c-.03-2.89 2.36-4.27 2.47-4.34-1.35-1.97-3.44-2.24-4.18-2.27-1.78-.18-3.47 1.05-4.37 1.05-.9 0-2.29-1.02-3.77-1-1.94.03-3.72 1.13-4.72 2.86-2.01 3.49-.51 8.66 1.45 11.5.96 1.39 2.1 2.95 3.6 2.89 1.45-.06 2-.93 3.75-.93s2.25.93 3.78.9c1.56-.03 2.55-1.41 3.5-2.8 1.1-1.61 1.55-3.17 1.58-3.25-.04-.02-3.03-1.16-3.09-4.61ZM14.16 4.06c.8-.97 1.34-2.32 1.19-3.66-1.15.05-2.55.77-3.38 1.73-.74.86-1.39 2.23-1.22 3.55 1.29.1 2.6-.65 3.41-1.62Z" />
        </svg>
      ),
    },
    {
      key: "windows",
      label: t.download.cards[2].label,
      sub: t.download.cards[2].sub,
      icon: (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden>
          <path d="M3 5.5 10.5 4.4v7.1H3V5.5Zm9 7.5H3v6l7.5 1.1V13Zm1.5-9.9L21 1.5v10h-7.5V3.1Zm7.5 9.9v9.4l-7.5-1.4v-8H21Z" />
        </svg>
      ),
    },
    {
      key: "linux",
      label: t.download.cards[3].label,
      sub: t.download.cards[3].sub,
      icon: (
        <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden>
          <path d="M12.5 1.6c-1.5 0-2.7 1.2-2.9 2.8-.1.7-.1 1.5-.3 2.1-.3 1-1 1.9-1.3 2.9-.2.7-.3 1.5-.4 2.2-.1.6-.2 1.3-.5 1.8-.3.6-.8 1.1-1.2 1.7-.3.4-.6.9-.8 1.4-.2.6-.3 1.3-.2 1.9.1.5.4 1.1.8 1.3.4.3 1 .4 1.5.5.6.2 1.2.3 1.9.4.8.1 1.6.2 2.4.2 1.3 0 2.6-.1 3.8-.4.7-.2 1.4-.5 1.9-1 .4-.4.6-1 .5-1.6-.1-.7-.5-1.3-.9-1.9-.4-.6-.9-1.2-1.2-1.8-.3-.6-.4-1.2-.5-1.9-.1-.8-.2-1.6-.4-2.4-.2-1-.7-1.9-1-2.9-.2-.7-.2-1.4-.3-2.1-.2-1.6-1.3-2.8-2.6-2.9l-.5-.1Zm-1.9 3.5c.5-.1 1 .1 1.1.6.1.5-.2 1-.7 1.1-.5.1-1-.2-1.1-.6-.1-.5.2-1 .7-1.1Zm3.4 0c.5-.1 1 .2 1.1.6.1.5-.2 1-.7 1.1-.5.1-1-.1-1.1-.6-.1-.5.2-1 .7-1.1Zm-3.2 2.1c.5-.3 1.1-.4 1.7-.3.6.1 1.1.4 1.4.9.1.2.1.4-.1.6-.3.2-.8.1-1.2 0-.5-.1-1.1 0-1.5.3-.2.1-.4.1-.5-.1-.1-.2-.1-.4 0-.6.1-.4.1-.6.2-.8Zm-4.3 8.1c.4-.3.9-.6 1.4-.7.5-.1 1-.1 1.5 0 .4.1.7.3.9.6.1.2.1.5-.1.7-.3.3-.8.4-1.3.4-.6 0-1.2-.1-1.7-.3-.3-.1-.6-.3-.7-.5v-.2Zm5.9-.3c.4-.2.9-.4 1.4-.4.5 0 1 .1 1.4.3.3.2.6.4.7.7.1.3-.1.6-.3.7-.4.2-.9.2-1.3.2-.5 0-1.1-.1-1.5-.3-.3-.1-.5-.3-.6-.5 0-.3 0-.5.2-.7Z" />
        </svg>
      ),
    },
  ];

  return (
    <section id="download" className="noise bg-[var(--peach)]">
      <div className="mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-28">
        <Reveal className="text-center">
          <p className="font-display text-sm tracking-[0.3em] text-[var(--ink-soft)]">
            {t.download.kicker}
          </p>
          <h2 className="font-display mt-3 text-4xl tracking-wide md:text-6xl">
            <BounceText text={t.download.title} />
          </h2>
          {state === "ready" && release && (
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--ink-soft)]">
              <span className="tag-pill !bg-[var(--mint)]">{release.tag}</span>
              {t.download.released} {release.date}
            </p>
          )}
        </Reveal>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {platforms.map((p, i) => {
            const assets = assetsFor(p.key);
            return (
              <Reveal key={p.key} delay={i * 110}>
                <div className="card-line hover-lift flex h-full flex-col rounded-[24px] bg-white p-7 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-[1.5px] border-[var(--line)] bg-[var(--cream)]">
                    {p.icon}
                  </div>
                  <h3 className="font-display mt-4 text-2xl tracking-wide">{p.label}</h3>
                  {p.sub && (
                    <p className="mt-1 text-sm font-bold text-[var(--ink-soft)]">{p.sub}</p>
                  )}

                  <div className="mt-auto flex flex-col gap-2 pt-6">
                    {state === "loading" ? (
                      <span className="btn-pill w-full justify-center opacity-60">{t.download.loading}</span>
                    ) : state === "ready" && assets.length > 0 ? (
                      assets.map((asset) => (
                        <div key={asset.name} className="flex flex-col items-center gap-2">
                          <a href={asset.url}
                            aria-label={`${asset.url === asset.github ? "GitHub" : fast} · ${asset.name}`}
                            className="btn-pill btn-pill--dark w-full justify-center !px-2 !text-[13px]">
                            ↓ {asset.url === asset.github ? "GitHub" : fast} · {shortLabel(asset.name)}
                          </a>
                          <div className="text-center text-xs">
                            {formatSize(asset.size)}
                            {asset.url !== asset.github && (
                              <> · <a className="underline underline-offset-2" href={asset.github}
                                aria-label={`${alternate} · ${asset.name}`}>{alternate}</a></>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <a className="btn-pill w-full justify-center" href={RELEASES_URL}>{t.download.emptyLink}</a>
                    )}
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>

        {state === "empty" && (
          <Reveal delay={200}>
            <div className="card-line mx-auto mt-10 flex max-w-2xl flex-col items-center gap-4 rounded-[24px] bg-[var(--cream)] px-8 py-8 text-center md:flex-row md:text-left">
              <FlowerMark className="heartbeat h-10 w-10 shrink-0 text-[var(--pink-deep)]" />
              <div>
                <p className="font-display text-xl tracking-wide">{t.download.emptyTitle}</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-soft)]">
                  {t.download.emptyBody}
                </p>
              </div>
              <a
                href={RELEASES_URL}
                target="_blank"
                rel="noreferrer"
                className="btn-pill btn-pill--pink shrink-0 md:ml-auto"
              >
                {t.download.emptyLink}
              </a>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
