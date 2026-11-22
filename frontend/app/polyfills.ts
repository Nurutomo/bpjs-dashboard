// Polyfills and Legacy Browser / Device Support for Chrome 90+ and Older Browsers
// This runs before application logic to ensure missing standard APIs exist.

if (typeof window !== "undefined") {
  // 1. Array.prototype.at (Chrome 92+)
  if (!Array.prototype.at) {
    Array.prototype.at = function (index: number) {
      const len = this.length;
      let relativeIndex = Number(index) || 0;
      if (relativeIndex < 0) relativeIndex += len;
      if (relativeIndex < 0 || relativeIndex >= len) return undefined;
      return this[relativeIndex];
    };
  }

  // 2. String.prototype.at (Chrome 92+)
  if (!String.prototype.at) {
    String.prototype.at = function (index: number) {
      const len = this.length;
      let relativeIndex = Number(index) || 0;
      if (relativeIndex < 0) relativeIndex += len;
      if (relativeIndex < 0 || relativeIndex >= len) return "";
      return this.charAt(relativeIndex);
    };
  }

  // 3. Object.hasOwn (Chrome 93+)
  if (!Object.hasOwn) {
    Object.hasOwn = function (obj: object, prop: PropertyKey) {
      return Object.prototype.hasOwnProperty.call(obj, prop);
    };
  }

  // 4. crypto.randomUUID (Chrome 92+)
  if (typeof crypto !== "undefined" && !crypto.randomUUID) {
    crypto.randomUUID = function () {
      return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c: string) => {
        const num = Number(c);
        const randomByte = crypto.getRandomValues(new Uint8Array(1))[0];
        return (num ^ (randomByte & (15 >> (num / 4)))).toString(16);
      }) as `${string}-${string}-${string}-${string}-${string}`;
    };
  }

  // 5. structuredClone (Chrome 98+)
  if (!window.structuredClone) {
    window.structuredClone = function <T>(value: T): T {
      if (value === undefined) return undefined as any;
      try {
        return JSON.parse(JSON.stringify(value));
      } catch {
        return value;
      }
    };
  }

  // 6. Array.prototype.findLast (Chrome 97+)
  if (!Array.prototype.findLast) {
    Array.prototype.findLast = function (predicate: Function, thisArg?: any) {
      for (let i = this.length - 1; i >= 0; i--) {
        if (predicate.call(thisArg, this[i], i, this)) return this[i];
      }
      return undefined;
    };
  }

  // 7. Array.prototype.findLastIndex (Chrome 97+)
  if (!Array.prototype.findLastIndex) {
    Array.prototype.findLastIndex = function (predicate: Function, thisArg?: any) {
      for (let i = this.length - 1; i >= 0; i--) {
        if (predicate.call(thisArg, this[i], i, this)) return i;
      }
      return -1;
    };
  }

  // 8. Runtime CSS Cascade Layer unwrap for Chrome < 99 (Chrome 90)
  // Only runs if CSSLayerBlockRule is truly undefined (Chrome < 99).
  if (typeof (window as any).CSSLayerBlockRule === "undefined") {
    const unwrapCss = (rawCss: string) => {
      let result = "";
      let i = 0;
      while (i < rawCss.length) {
        if (rawCss.startsWith("@layer", i)) {
          const braceIdx = rawCss.indexOf("{", i);
          const semiIdx = rawCss.indexOf(";", i);
          if (semiIdx !== -1 && (braceIdx === -1 || semiIdx < braceIdx)) {
            i = semiIdx + 1;
            continue;
          }
          if (braceIdx !== -1) {
            i = braceIdx + 1;
            let depth = 1;
            const start = i;
            while (i < rawCss.length && depth > 0) {
              if (rawCss[i] === "{") depth++;
              else if (rawCss[i] === "}") {
                depth--;
                if (depth === 0) break;
              }
              i++;
            }
            const inner = rawCss.slice(start, i);
            result += unwrapCss(inner);
            i++;
            continue;
          }
        }
        result += rawCss[i];
        i++;
      }
      return result;
    };

    const handleStyleSheet = (linkHref: string) => {
      fetch(linkHref)
        .then((r) => r.text())
        .then((css) => {
          if (css.includes("@layer")) {
            const unwrapped = unwrapCss(css);
            const style = document.createElement("style");
            style.setAttribute("data-legacy-unlayer", "true");
            style.textContent = unwrapped;
            document.head.appendChild(style);
          }
        })
        .catch(() => {});
    };

    const fixLayers = () => {
      const links = document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]');
      links.forEach((l) => {
        if (l.href && !l.dataset.layerProcessed) {
          l.dataset.layerProcessed = "true";
          handleStyleSheet(l.href);
        }
      });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fixLayers);
    } else {
      fixLayers();
    }
  }
}

export {};
