import { useEffect, useState } from 'react';

/** Размер 1rem в пикселях (зависит от размера экрана, см. global.css). */
export function useRootFontSize(): number {
  const [rem, setRem] = useState(16);
  useEffect(() => {
    const read = () => setRem(parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);
  return rem;
}
