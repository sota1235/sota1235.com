export const isExternal = (href: string) => /^https?:\/\//.test(href)

export const externalLinkProps = (href: string) =>
  isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {}
