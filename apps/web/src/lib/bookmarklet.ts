import { LIMITS } from '@sevd/core'

export function generateBookmarkletSource(origin: string): string {
  const cleanOrigin = origin.trim().replace(/\/+$/, '')
  const serializedOrigin = JSON.stringify(cleanOrigin)
  const maxTextLength = LIMITS.NOTE_MAX_LENGTH

  return [
    '(() => {',
    `const o=${serializedOrigin};`,
    'const u=encodeURIComponent(location.href);',
    "const t=encodeURIComponent(document.title||'');",
    `const s=encodeURIComponent((window.getSelection?window.getSelection().toString():'').slice(0,${maxTextLength}));`,
    `const el=document.querySelector('link[rel~="icon"], link[rel="apple-touch-icon"]');`,
    "const ic=encodeURIComponent(el&&el.href?el.href:'');",
    'const w=440,h=580;',
    'const l=Math.max(0,(screen.width-w)/2);',
    'const tp=Math.max(0,(screen.height-h)/2);',
    'window.open(`${o}/save?url=${u}&title=${t}&text=${s}&icon=${ic}&source=bookmarklet`,\'sevd_capture\',`width=${w},height=${h},left=${l},top=${tp},noopener=0`);',
    '})();',
  ].join('')
}

export function generateBookmarkletUrl(origin: string): string {
  return `javascript:${encodeURIComponent(generateBookmarkletSource(origin))}`
}
