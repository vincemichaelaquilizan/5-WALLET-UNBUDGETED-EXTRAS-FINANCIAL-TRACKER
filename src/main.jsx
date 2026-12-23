import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import dashboardMarkup from './legacy-dashboard.html?raw';
import './legacy.css';

function App() {
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const script = document.createElement('script');
    script.src = '/legacy.js';
    script.onerror = () => {
      setLoadError('The tracker could not initialize. Reload the page to try again.');
    };
    document.body.appendChild(script);

    return () => script.remove();
  }, []);

  return (
    <>
      <div dangerouslySetInnerHTML={{ __html: dashboardMarkup }} />
      {loadError && (
        <p role="alert" style={{ padding: '1rem', color: '#b91c1c' }}>
          {loadError}
        </p>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
