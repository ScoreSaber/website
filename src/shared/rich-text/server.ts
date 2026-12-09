import sanitizeHtml from 'sanitize-html';

import { isAllowedRichTextIframe, isAllowedRichTextImage, richTextPolicy } from '@/shared/rich-text';

type SanitizeOptions = NonNullable<Parameters<typeof sanitizeHtml>[1]>;

const mediaSanitizeHooks: Pick<SanitizeOptions, 'transformTags' | 'exclusiveFilter'> = {
   transformTags: {
      img: (_tagName, attribs) => ({
         tagName: 'img',
         attribs: sanitizeMediaAttrs(attribs, isAllowedRichTextImage)
      }),
      iframe: (_tagName, attribs) => ({
         tagName: 'iframe',
         attribs: sanitizeMediaAttrs(attribs, isAllowedRichTextIframe)
      })
   },
   exclusiveFilter: (frame) => {
      if (frame.tag === 'img') return !isAllowedRichTextImage(frame.attribs.src ?? '');
      if (frame.tag === 'iframe') return !isAllowedRichTextIframe(frame.attribs.src ?? '');
      return false;
   }
};

const richTextSanitizeOptions: SanitizeOptions = {
   allowedTags: [...richTextPolicy.tags],
   allowedAttributes: {
      '*': ['style', 'alt', 'title'],
      a: ['href', 'rel', 'target', 'style', 'title'],
      img: ['src', 'width', 'height', 'alt', 'title', 'style'],
      iframe: ['src', 'width', 'height', 'allowfullscreen', 'title', 'style']
   },
   allowedStyles: {
      '*': richTextPolicy.styles
   },
   allowedSchemes: ['http', 'https', 'mailto'],
   allowedSchemesAppliedToAttributes: ['href', 'src'],
   allowProtocolRelative: false,
   allowedIframeHostnames: [...richTextPolicy.iframeHosts],
   parseStyleAttributes: true,
   ...mediaSanitizeHooks
};

const textOnlyOptions: SanitizeOptions = {
   allowedTags: [],
   allowedAttributes: {},
   textFilter: (text) => text.replace(/\u00a0/g, ' ')
};

const mediaContentOptions: SanitizeOptions = {
   allowedTags: ['hr', 'img', 'iframe'],
   allowedAttributes: {
      img: ['src'],
      iframe: ['src']
   },
   allowedSchemes: ['https'],
   ...mediaSanitizeHooks
};

export function sanitizeRichTextHtml(value: string) {
   const sanitized = sanitizeHtml(value, richTextSanitizeOptions);
   const hasContent = sanitizeHtml(sanitized, textOnlyOptions).trim().length > 0 || sanitizeHtml(sanitized, mediaContentOptions).trim().length > 0;
   return hasContent ? sanitized : '';
}

function sanitizeMediaAttrs(attribs: sanitizeHtml.Attributes, isAllowedSrc: (src: string) => boolean) {
   const next = { ...attribs };
   if (!isAllowedSrc(next.src ?? '')) delete next.src;
   if (next.width && !/^\d{1,4}$/.test(next.width)) delete next.width;
   if (next.height && !/^\d{1,4}$/.test(next.height)) delete next.height;
   return next;
}
