import { ArrowLeft } from 'lucide-react';
import { navigate as go } from '../../utils/navigate.js';
import GlobalSearch from './GlobalSearch.jsx';
import './SearchPage.css';

export default function SearchPage() {
  return (
    <div className="sp-page">
      <header className="sp-header">
        <button type="button" className="sp-back" onClick={() => go('/home')} aria-label="Back to home">
          <ArrowLeft size={22} />
        </button>
        <h1 style={{ margin: 0, fontSize: 18 }}>Search</h1>
      </header>

      <main className="sp-body">
        <GlobalSearch inline showConnect autoFocus />
      </main>
    </div>
  );
}
