import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent, within } from '@testing-library/react'
import LinkPreviewCard from './LinkPreviewCard'
import type { OgData } from '../../lib/chat/domain/types'

function baseProps() {
  const og: OgData = {
    url: 'https://example.com/article',
    title: 'Example Article',
    description: 'A short description of the article.',
    image: 'https://example.com/og.png',
    site_name: 'Example',
    kind: 'link',
  }
  return { og, onOpen: vi.fn() }
}

describe('LinkPreviewCard', () => {
  it('renders all fields', () => {
    const props = baseProps()
    const { container } = render(<LinkPreviewCard {...props} />)
    expect(within(container).getByText('Example Article')).toBeTruthy()
    expect(within(container).getByText('A short description of the article.')).toBeTruthy()
    expect(within(container).getByText('Example')).toBeTruthy()
    // Decorative image (alt="") has no accessible "img" role, so
    // query it directly rather than via getByRole.
    const img = container.querySelector('img') as HTMLImageElement
    expect(img).not.toBeNull()
    expect(img.src).toBe('https://example.com/og.png')
  })

  it('renders text-only when image is missing', () => {
    const props = baseProps()
    props.og = { ...props.og, image: undefined }
    const { container } = render(<LinkPreviewCard {...props} />)
    expect(container.querySelector('img')).toBeNull()
    expect(within(container).getByText('Example Article')).toBeTruthy()
    expect(within(container).getByText('A short description of the article.')).toBeTruthy()
  })

  it('removes the image column on a broken image', () => {
    const props = baseProps()
    const { container } = render(<LinkPreviewCard {...props} />)
    const img = container.querySelector('img') as HTMLImageElement
    fireEvent.error(img)
    expect(container.querySelector('img')).toBeNull()
    expect(within(container).getByText('Example Article')).toBeTruthy()
  })

  it('calls onOpen with the url when clicked', () => {
    const props = baseProps()
    const { container } = render(<LinkPreviewCard {...props} />)
    fireEvent.click(within(container).getByRole('button'))
    expect(props.onOpen).toHaveBeenCalledWith('https://example.com/article')
  })

  it('falls back to hostname when title is missing', () => {
    const props = baseProps()
    props.og = { ...props.og, title: undefined }
    const { container } = render(<LinkPreviewCard {...props} />)
    expect(within(container).getByText('example.com')).toBeTruthy()
  })
})
