"use client";

import { useState, ChangeEvent, FormEvent } from "react";

interface BrandData {
  brandName: string;
  logo: string | null;
  icon: string | null;
  fonts: string[];
  colors: string[];
  description: string;
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [brandData, setBrandData] = useState<BrandData | null>(null);
  const [error, setError] = useState("");

  const extractBrandInfo = async (targetUrl: string): Promise<BrandData> => {
    // Normalize URL
    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      targetUrl = "https://" + targetUrl;
    }

    try {
      // Fetch the website HTML directly
      const response = await fetch(targetUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
        },
      });

      if (!response.ok) throw new Error("Failed to fetch website");

      const html = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, "text/html");

      // Extract brand name
      let brandName =
        doc.querySelector("meta[property='og:title']")?.getAttribute("content") ||
        doc.querySelector("meta[name='title']")?.getAttribute("content") ||
        doc.querySelector("title")?.textContent ||
        "Unknown Brand";

      // Extract logo (multiple sources)
      let logo =
        doc.querySelector("meta[property='og:image']")?.getAttribute("content") ||
        doc.querySelector("link[rel='apple-touch-icon']")?.getAttribute("href") ||
        doc.querySelector("link[rel='icon']")?.getAttribute("href") ||
        doc.querySelector("link[rel='shortcut icon']")?.getAttribute("href") ||
        null;

      // Resolve relative URLs for logo
      if (logo && !logo.startsWith("http")) {
        const urlObj = new URL(targetUrl);
        logo = new URL(logo, urlObj.origin).href;
      }

      // Extract favicon/icon
      let icon = doc.querySelector("link[rel='icon']")?.getAttribute("href") || null;
      if (icon && !icon.startsWith("http")) {
        const urlObj = new URL(targetUrl);
        icon = new URL(icon, urlObj.origin).href;
      }

      // Extract fonts
      const fonts = new Set<string>();
      const styleElements = doc.querySelectorAll("style");
      styleElements.forEach((style) => {
        const fontMatches = style.textContent?.match(/font-family\s*:\s*['"]?([^;'"\n]+)['"]?/gi) || [];
        fontMatches.forEach((match) => {
          const fontName = match.replace(/font-family\s*:\s*['"]?/i, "").replace(/['"]?$/i, "").trim();
          if (fontName) fonts.add(fontName);
        });
      });

      // Also check link tags for Google Fonts and others
      const linkElements = doc.querySelectorAll("link[href*='fonts.googleapis'], link[href*='fonts.google']");
      linkElements.forEach((link) => {
        const href = link.getAttribute("href") || "";
        const fontMatches = href.match(/family=([^&]+)/);
        if (fontMatches) {
          const fontNames = decodeURIComponent(fontMatches[1]).split("|");
          fontNames.forEach((font) => fonts.add(font));
        }
      });

      // Extract colors from CSS
      const colors = new Set<string>();
      const rgbColorRegex = /#[0-9A-F]{6}|#[0-9A-F]{3}|rgb\([^)]+\)|rgba\([^)]+\)/gi;

      styleElements.forEach((style) => {
        const colorMatches = style.textContent?.match(rgbColorRegex) || [];
        colorMatches.slice(0, 10).forEach((color) => colors.add(color));
      });

      // Extract meta description
      const description =
        doc.querySelector("meta[name='description']")?.getAttribute("content") ||
        "No description available";

      return {
        brandName: brandName.substring(0, 100),
        logo,
        icon,
        fonts: Array.from(fonts).slice(0, 8),
        colors: Array.from(colors).slice(0, 10),
        description,
      };
    } catch (err) {
      throw new Error(`Failed to extract brand information: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setBrandData(null);

    if (!url.trim()) {
      setError("Please enter a valid URL");
      return;
    }

    setLoading(true);
    try {
      const data = await extractBrandInfo(url);
      setBrandData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-4xl">
        {!brandData ? (
          <div className="bg-white/10 backdrop-blur-md rounded-lg shadow-2xl p-8 border border-white/20">
            <h1 className="text-3xl font-bold text-white mb-2">Brand Extractor</h1>
            <p className="text-slate-300 mb-6">Extract brand information from websites</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-white mb-2">
                  Extractor
                </label>
                <input
                  type="text"
                  value={url}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full px-4 py-3 rounded-lg bg-white/5 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/50 transition-all"
                  disabled={loading}
                />
              </div>

              {error && (
                <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-200 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-6 bg-linear-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 disabled:from-slate-600 disabled:to-slate-700 text-white font-semibold py-3 rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95 disabled:cursor-not-allowed disabled:scale-100"
              >
                {loading ? "Extracting..." : "Extract Brand"}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-white/10 backdrop-blur-md rounded-lg shadow-2xl p-8 border border-white/20">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-white">{brandData.brandName}</h2>
                <button
                  onClick={() => {
                    setBrandData(null);
                    setUrl("");
                  }}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors"
                >
                  ← Back
                </button>
              </div>

              {/* Logo and Icon Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {brandData.logo && (
                  <div className="bg-white/5 rounded-lg p-6 border border-white/20">
                    <h3 className="text-sm font-semibold text-slate-300 mb-3">Logo</h3>
                    <img
                      src={brandData.logo}
                      alt="Brand Logo"
                      className="max-h-32 max-w-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23374151' width='100' height='100'/%3E%3C/svg%3E";
                      }}
                    />
                  </div>
                )}

                {brandData.icon && (
                  <div className="bg-white/5 rounded-lg p-6 border border-white/20">
                    <h3 className="text-sm font-semibold text-slate-300 mb-3">Icon/Favicon</h3>
                    <img
                      src={brandData.icon}
                      alt="Brand Icon"
                      className="w-32 h-32 object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Crect fill='%23374151' width='100' height='100'/%3E%3C/svg%3E";
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Description */}
              {brandData.description && (
                <div className="bg-white/5 rounded-lg p-6 border border-white/20 mb-8">
                  <h3 className="text-sm font-semibold text-slate-300 mb-2">Description</h3>
                  <p className="text-slate-200 text-sm leading-relaxed">{brandData.description}</p>
                </div>
              )}

              {/* Fonts Section */}
              {brandData.fonts.length > 0 && (
                <div className="bg-white/5 rounded-lg p-6 border border-white/20 mb-8">
                  <h3 className="text-sm font-semibold text-slate-300 mb-4">Fonts Used</h3>
                  <div className="space-y-2">
                    {brandData.fonts.map((font, index) => (
                      <div
                        key={index}
                        className="px-4 py-2 bg-white/5 rounded border border-white/10 text-slate-200 text-sm"
                        style={{ fontFamily: font }}
                      >
                        {font}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Colors Section */}
              {brandData.colors.length > 0 && (
                <div className="bg-white/5 rounded-lg p-6 border border-white/20">
                  <h3 className="text-sm font-semibold text-slate-300 mb-4">Colors Detected</h3>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                    {brandData.colors.map((color, index) => (
                      <div key={index} className="space-y-2">
                        <div
                          className="w-full h-20 rounded-lg border border-white/20 shadow-lg"
                          style={{ backgroundColor: color }}
                        />
                        <p className="text-xs text-slate-300 text-center truncate">{color}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
