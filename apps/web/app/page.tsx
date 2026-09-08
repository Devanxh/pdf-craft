import Link from 'next/link';

export default function Home() {
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '64px 24px' }}>
      <p style={{ marginBottom: 8, fontSize: 14, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        PDF Craft
      </p>
      <h1 style={{ margin: '0 0 16px', fontSize: 48, lineHeight: 1.05 }}>
        A client-side PDF editor.
      </h1>
      <p style={{ maxWidth: 680, fontSize: 18, lineHeight: 1.6, color: '#555' }}>
        PDF files stay in your browser. We will build the editor around a structured document model,
        PDF.js rendering, and PDF-native export.
      </p>
      <div style={{ marginTop: 32, display: 'flex', gap: 12 }}>
        <button disabled style={{ padding: '12px 18px', border: 0, borderRadius: 8, cursor: 'not-allowed' }}>
          Upload PDF — coming next
        </button>
        <Link href="https://github.com/Devanxh/pdf-craft" style={{ padding: '12px 18px' }}>
          View source
        </Link>
      </div>
    </main>
  );
}
