import React, { useState } from 'react';
import { publicImageSource } from '../lib/publicImageSource';

const defaultFallback = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100" viewBox="0 0 160 100"><g fill="none" stroke="#72829d" stroke-width="2"><rect x="54" y="30" width="52" height="40" rx="4"/><path d="m54 61 14-12 10 8 10-10 18 14"/><circle cx="93" cy="41" r="4"/></g></svg>'
);

export default function PublicImage({ src, srcSet, fallback = defaultFallback, ...props }) {
  const [failedSource, setFailedSource] = useState(null);
  const source = publicImageSource(src);
  const usingFallback = !source || failedSource === source;

  return (
    <img
      {...props}
      src={usingFallback ? fallback : source}
      srcSet={usingFallback ? undefined : srcSet}
      data-image-fallback={usingFallback || undefined}
      onError={usingFallback ? undefined : () => setFailedSource(source)}
    />
  );
}
