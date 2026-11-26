'use client'

import React from 'react'

export interface QuestionImageDisplayItem {
  url: string
  caption?: string
}

export function QuestionImagesGallery({
  images,
  fallbackUrl,
  maxHeightClass = 'max-h-64',
}: {
  images?: QuestionImageDisplayItem[] | null
  fallbackUrl?: string | null
  maxHeightClass?: string
}) {
  const list: QuestionImageDisplayItem[] =
    Array.isArray(images) && images.length > 0
      ? images.filter((item) => Boolean(item?.url))
      : fallbackUrl
      ? [{ url: fallbackUrl, caption: '' }]
      : []

  if (list.length === 0) return null

  return (
    <div
      className={`grid gap-3 my-2 ${
        list.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
      }`}
    >
      {list.map((img, idx) => (
        <figure
          key={`${img.url.slice(0, 24)}-${idx}`}
          className="rounded-xl overflow-hidden border border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 p-2 flex flex-col items-center gap-1.5"
        >
          <img
            src={img.url}
            alt={img.caption || `Hình minh họa ${idx + 1}`}
            className={`${maxHeightClass} max-w-full object-contain rounded-lg`}
          />
          {img.caption && (
            <figcaption className="text-[11px] text-slate-600 dark:text-neutral-400 italic text-center px-2">
              {img.caption}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
}
