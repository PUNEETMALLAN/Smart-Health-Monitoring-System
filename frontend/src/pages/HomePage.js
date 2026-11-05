import React from 'react';

const HomePage = ({ onSignIn, onRegister }) => (
  <div className="home-page">
    <main className="home-hero">
      <section className="home-copy">
        <p className="home-eyebrow"><span /> SMART HEALTH · YOUR HEALTH, OUR PRIORITY</p>
        <h1>Your health,<br /><em>in clearer focus.</em></h1>
        <p className="home-description">
          Bring your health information together, make sense of your reports, and keep an eye on the trends that matter to you.
        </p>
        <div className="home-actions">
          <button type="button" className="home-primary-action" onClick={onRegister}>
            Create an account <span aria-hidden="true">→</span>
          </button>
          <button type="button" className="home-secondary-action" onClick={onSignIn}>
            Sign in
          </button>
        </div>
        <p className="home-caption">A thoughtful space for your health journey.</p>
      </section>

      <section className="home-feature-stack" aria-label="Smart Health features">
        <article className="home-feature-card">
          <span className="home-feature-index">01 / REPORTS</span>
          <div className="home-feature-icon" aria-hidden="true">⌕</div>
          <h2>Understand your reports</h2>
          <p>Get clear summaries of uploaded health reports and the measurements they contain.</p>
        </article>
        <article className="home-feature-card">
          <span className="home-feature-index">02 / CONNECTED HEALTH</span>
          <div className="home-feature-icon" aria-hidden="true">♡</div>
          <h2>Keep an eye on trends</h2>
          <p>Review saved readings and connect a compatible Bluetooth heart-rate device.</p>
        </article>
        <div className="home-feature-footnote">Your information, organized in one place.</div>
      </section>
    </main>
    <footer className="home-footer"><span>Smart Health</span><span>Care starts with understanding.</span></footer>
  </div>
);

export default HomePage;
