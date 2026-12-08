import type { AnchorHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';

/** Lets Astryx links and buttons with an `href` navigate client-side; external URLs stay plain anchors. */
export default function RouterLink({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
    return href?.startsWith('/') ? <Link to={href} {...rest} /> : <a href={href} {...rest} />;
}
