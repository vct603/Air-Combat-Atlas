declare const __ACA_CONTENT_MODE__: 'published' | 'preview'
declare const __ACA_BUILD_TIME__: string
declare const __ACA_COMMIT__: string
declare const __ACA_REPOSITORY__: string

declare module 'virtual:aca-content' {
  const content: import('../schema/bundle.ts').ContentBundle
  export default content
}

interface Window {
  /** Set by the hidden thumbnail route once the scene has rendered. */
  __ACA_THUMBNAIL_READY__?: boolean
}
