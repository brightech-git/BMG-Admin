// Shows a label exactly as it prints: the same HTML in an iframe, so the app's own styles cannot change it.
//   <LabelPreview html={html} scale={0.9} />
import { labelDocument } from '../lib/renderLabel';

const W = 384;
const H = 576;

export const LabelPreview = ({ html, scale = 1, className = '' }) => (
    <div className={`relative overflow-hidden rounded-md bg-white shadow-[0_8px_28px_rgba(16,24,40,0.18)] ${className}`} style={{ width: W * scale, height: H * scale }}>
        <iframe
            title="Label Preview"
            srcDoc={labelDocument(html)}
            scrolling="no"
            tabIndex={-1}
            className="pointer-events-none absolute left-0 top-0 border-0"
            style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: '0 0' }}
        />
    </div>
);

export default LabelPreview;
