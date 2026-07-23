import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, within, waitFor } from '@testing-library/react'
import LinkPreviewList, { extractUrls } from './LinkPreviewList'
import { useUnfurlStore, fetchUnfurl } from '../../lib/chat/unfurlStore'

vi.mock('../../lib/chat/unfurlStore', async () => {
  const actual = await vi.importActual<typeof import('../../lib/chat/unfurlStore')>('../../lib/chat/unfurlStore')
  return { ...actual, fetchUnfurl: vi.fn() }
})

function resetStore() {
  useUnfurlStore.setState({ cache: {} })
}

describe('extractUrls', () => {
  it('extracts, dedupes and strips trailing punctuation', () => {
    const content = 'see https://example.com/a) and https://example.com/a again, plus https://example.com/b.'
    expect(extractUrls(content)).toEqual(['https://example.com/a', 'https://example.com/b'])
  })

  it('caps at 3 urls', () => {
    const content = 'https://a.com https://b.com https://c.com https://d.com'
    expect(extractUrls(content).length).toBe(3)
  })

  it('ignores urls inside an image-marker payload', () => {
    const content = 'look https://good.com __late_image__:https://cdn.internal/x.png'
    expect(extractUrls(content)).toEqual(['https://good.com'])
  })

  it('ignores urls inside an images-marker json payload', () => {
    const content = 'cap https://good.com __late_images__:["https://cdn/1.png","https://cdn/2.png"]'
    expect(extractUrls(content)).toEqual(['https://good.com'])
  })

  it('returns nothing when the only urls are in the marker payload', () => {
    expect(extractUrls('__late_image__:https://cdn/x.png')).toEqual([])
  })
})

describe('LinkPreviewList', () => {
  beforeEach(() => {
    resetStore()
    vi.mocked(fetchUnfurl).mockReset()
  })

  it('renders a card once the store resolves kind: link', async () => {
    vi.mocked(fetchUnfurl).mockResolvedValue({ url: 'https://example.com/x', title: 'X', kind: 'link' })
    const onOpen = vi.fn()
    const { container } = render(
      <LinkPreviewList content="check https://example.com/x out" ogData={null} onOpen={onOpen} />,
    )
    await waitFor(() => expect(within(container).getByText('X')).toBeTruthy(), { timeout: 500 })
  })

  it('renders nothing for kind: error', async () => {
    vi.mocked(fetchUnfurl).mockResolvedValue({ url: 'https://example.com/bad', kind: 'error' })
    const onOpen = vi.fn()
    const { container } = render(
      <LinkPreviewList content="check https://example.com/bad out" ogData={null} onOpen={onOpen} />,
    )
    await waitFor(() => expect(vi.mocked(fetchUnfurl)).toHaveBeenCalled(), { timeout: 500 })
    expect(container.querySelector('button')).toBeNull()
  })

  it('seeds from server-pushed ogData without calling the fetcher', async () => {
    const og = { url: 'https://example.com/seeded', title: 'Seeded', kind: 'link' as const }
    const onOpen = vi.fn()
    const { container } = render(
      <LinkPreviewList content="see https://example.com/seeded" ogData={og} onOpen={onOpen} />,
    )
    await waitFor(() => expect(within(container).getByText('Seeded')).toBeTruthy())
    expect(fetchUnfurl).not.toHaveBeenCalled()
  })
})
