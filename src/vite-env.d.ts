/// <reference types="vite/client" />

import 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'site-header': React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & { 'site-title'?: string; 'active-path'?: string },
        HTMLElement
      >;
    }
  }
}
