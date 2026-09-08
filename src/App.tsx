const githubUrl = 'https://github.com/Devanxh/pdf-craft';

export default function App() {
  return (
    <main className="page-shell">
      <section className="hero">
        <p className="eyebrow">PDF Craft</p>
        <h1>A client-side PDF editor.</h1>
        <p className="description">
          PDF files stay in your browser. We are building the editor around a structured document
          model, PDF.js rendering, and PDF-native export.
        </p>
        <div className="actions">
          <button type="button" disabled>
            Upload PDF — coming next
          </button>
          <a href={githubUrl} target="_blank" rel="noreferrer">
            View source
          </a>
        </div>
      </section>
    </main>
  );
}
