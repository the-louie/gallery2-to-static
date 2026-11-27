/**
 * SkinBanner (THEME-ALBUM-01).
 *
 * Renders the active skin's banner (image and/or text, optionally linked) at the top of a skinned
 * album page. Returns null when there is no active skin or no banner, so it is inert on unskinned
 * albums. Colours come from the skin's CSS vars already applied to the page root.
 *
 * @module frontend/src/components/SkinBanner
 */

import { useSkin } from '@/contexts';
import './SkinBanner.css';

export function SkinBanner(): React.JSX.Element | null {
  const { skin } = useSkin();
  const banner = skin?.banner;
  if (!banner || (!banner.image && !banner.text)) return null;

  const content = (
    <>
      {banner.image && (
        <img className="skin-banner-image" src={banner.image} alt={banner.text ?? skin?.displayName ?? ''} />
      )}
      {banner.text && <span className="skin-banner-text">{banner.text}</span>}
    </>
  );

  return (
    <div className="skin-banner" data-skin={skin?.name}>
      {banner.link ? (
        <a className="skin-banner-link" href={banner.link} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      ) : (
        content
      )}
    </div>
  );
}
