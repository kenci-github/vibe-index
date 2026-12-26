import { test, expect } from '@playwright/test'
import { parseVideo } from '../../lib/video'

test('parseVideo builds player URLs and rejects everything else', () => {
  expect(parseVideo('https://www.tiktok.com/@a.b/video/7301234567890123456?x=1')?.embedUrl).toBe(
    'https://www.tiktok.com/player/v1/7301234567890123456?autoplay=1'
  )
  expect(parseVideo('https://www.instagram.com/reel/Cx_1-a/')?.embedUrl).toBe('https://www.instagram.com/reel/Cx_1-a/embed')
  expect(parseVideo('https://youtube.com/shorts/abc-_1')?.embedUrl).toContain('/embed/abc-_1?')
  expect(parseVideo('https://m.youtube.com/watch?v=abc')?.embedUrl).toContain('/embed/abc?')
  expect(parseVideo('https://youtu.be/abc')?.embedUrl).toContain('/embed/abc?')

  for (const bad of ['https://vm.tiktok.com/ZM123/', 'https://tiktok.com.evil.com/video/1', 'https://youtube.com/', 'javascript:alert(1)', 'nope']) {
    expect(parseVideo(bad)).toBeNull()
  }
})
