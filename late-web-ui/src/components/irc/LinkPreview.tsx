import type { OgData } from '../../lib/chat/domain/types'

interface LinkPreviewProps {
  og: OgData
  onOpen: (url: string) => void
}

/**
 * WhatsApp-style link-out preview card for a message. The OG image
 * (if any) always sits ON TOP as a full-width 16:9 banner, so every
 * card has the same shape regardless of the source image dimensions;
 * site name + title + description sit below. Clicking anywhere on the
 * card opens the original URL.
 *
 * Width comes from the message column, not from the card: `data-og-card`
 * lets MessageList lock the column to the message max-width whenever a
 * card is present, so the card and its bubble are always flush and every
 * card renders at the same size.
 */
export default function LinkPreview({ og, onOpen }: LinkPreviewProps) {
  const hasImage = !!og.image
  const title = og.title || og.url
  const siteName = og.site_name || hostnameOf(og.url)

  return (
    <button
      type="button"
      onClick={() => onOpen(og.url)}
      data-og-card
      className="block w-full text-left rounded-lg border border-slate-700/60 bg-slate-900/60 hover:border-indigo-500 hover:bg-slate-900 transition-colors overflow-hidden"
      aria-label={`Abrir ${title}`}
    >
      {hasImage && (
        <div className="w-full aspect-video bg-slate-950">
          <img
            src={og.image}
            alt=""
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              // Hide the banner if the image URL 404s.
              (e.currentTarget.parentElement as HTMLElement | null)?.remove()
            }}
          />
        </div>
      )}
      <div className="min-w-0 p-2.5">
        {siteName && (
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 truncate">
            {siteName}
          </div>
        )}
        <div className="text-sm font-semibold text-slate-100 line-clamp-2 leading-snug mt-0.5">
          {title}
        </div>
        {og.description && (
          <div className="text-xs text-slate-400 line-clamp-2 mt-0.5">
            {og.description}
          </div>
        )}
      </div>
    </button>
  )
}

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
