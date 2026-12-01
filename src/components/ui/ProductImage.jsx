import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '../../utils/cn';
import { getImage } from '../../utils/media';

const SIZES = { xs: 'h-8 w-8', sm: 'h-10 w-10', md: 'h-14 w-14', lg: 'h-20 w-20' };

/**
 * Product or banner thumbnail. Accepts the raw API value (path, JSON array string or array)
 * and shows a placeholder when the image is missing or fails to load.
 */
export const ProductImage = ({ src, alt = '', size = 'sm', rounded = 'rounded-lg', className, onClick }) => {
    const url = getImage(src, '');
    const [failed, setFailed] = useState(false);
    const box = cn('shrink-0 overflow-hidden border border-border bg-surface-muted', SIZES[size], rounded, className);

    if (!url || failed) {
        return (
            <span className={cn(box, 'inline-flex items-center justify-center text-mutedText')} aria-label={alt || 'No image'}>
                <ImageOff className="h-1/2 w-1/2" strokeWidth={1.5} />
            </span>
        );
    }
    return (
        <img
            src={url}
            alt={alt}
            loading="lazy"
            onClick={onClick}
            onError={() => setFailed(true)}
            className={cn(box, 'object-cover', onClick && 'cursor-zoom-in')}
        />
    );
};

export default ProductImage;
