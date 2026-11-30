import { stripEmoji } from '../lib/strip-emoji'

// Page H1 in the Apple display scale. Emoji are display noise here - the
// title tag / meta keep the original wording.
export default function PostTitle({ children, center = false }: { children: string; center?: boolean }) {
  return (
    <h1
      className={`text-[40px] sm:text-[52px] lg:text-[64px] font-semibold leading-[1.04] tracking-[-0.04em] text-gray-900 mt-12 md:mt-20 mb-4 ${
        center ? 'text-center' : 'text-left'
      }`}
      dangerouslySetInnerHTML={{ __html: stripEmoji(String(children ?? '')) }}
    />
  )
}
