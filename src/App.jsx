import React, { useCallback, useEffect, useState } from 'react';
import SceneView from './components/SceneView';
import {
  PROFILE,
  FEATURED_WORK,
  PROJECTS,
  ARTICLES,
} from './data/portfolioData';
import { ambientAudio } from './audio/ambientAudio';
import {
  GithubIcon,
  LinkedinIcon,
  ArrowUpRightIcon,
  SoundIcon,
  CloseIcon,
  MailIcon,
  CheckIcon,
} from './components/Icons';

const SECTIONS = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Work' },
];

const CAMERA_PRESETS = [
  { id: 'full', label: 'Full Desk' },
  { id: 'monitors', label: 'Monitors' },
  { id: 'desk', label: 'Close-Up' },
];

const App = () => {
  const [activeSection, setActiveSection] = useState(null);
  const [heroCollapsed, setHeroCollapsed] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [cameraPreset, setCameraPreset] = useState('full');
  const [emailCopied, setEmailCopied] = useState(false);

  const handleToggleSection = useCallback((id) => {
    setActiveSection((prev) => (prev === id ? null : id));
  }, []);

  const handleToggleAudio = useCallback(async () => {
    const playing = await ambientAudio.toggle();
    setAudioPlaying(playing);
  }, []);

  const handleLaptopClick = useCallback(() => {
    setActiveSection((prev) => (prev ? prev : 'projects'));
  }, []);

  const handleCopyEmail = useCallback(async () => {
    if (!PROFILE.links.email) return;
    try {
      await navigator.clipboard.writeText(PROFILE.links.email);
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${PROFILE.links.email}`;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setActiveSection(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="app-root">
      <SceneView
        audioPlaying={audioPlaying}
        drawerOpen={Boolean(activeSection)}
        cameraPreset={cameraPreset}
        onManualCamera={() => setCameraPreset(null)}
        onLaptopClick={handleLaptopClick}
        onToggleAudio={handleToggleAudio}
      />

      <div className="vignette" aria-hidden="true" />

      {/* Top Navigation */}
      <header className="topbar">
        <div className="nav-shell">
          <button
            type="button"
            className="brand-btn"
            onClick={() => {
              setActiveSection(null);
              setHeroCollapsed(false);
              setCameraPreset('full');
            }}
          >
            <span className="brand-name">{PROFILE.name}</span>
            <span className="brand-role">{PROFILE.shortRole}</span>
          </button>

          <nav className="nav-items" aria-label="Portfolio">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`nav-btn ${activeSection === s.id ? 'active' : ''}`}
                onClick={() => handleToggleSection(s.id)}
              >
                {s.label}
              </button>
            ))}
          </nav>

          <div className="social-icons">
            <a
              href={PROFILE.links.github}
              target="_blank"
              rel="noreferrer noopener"
              className="icon-link"
              aria-label="GitHub"
              title="GitHub"
            >
              <GithubIcon />
            </a>
            <a
              href={PROFILE.links.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              className="icon-link"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <LinkedinIcon />
            </a>
            {PROFILE.links.email && (
              <button
                type="button"
                className="icon-link icon-btn"
                onClick={handleCopyEmail}
                aria-label="Copy email address"
                title={emailCopied ? 'Copied email' : `Copy ${PROFILE.links.email}`}
              >
                {emailCopied ? <CheckIcon /> : <MailIcon />}
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          className={`sound-btn ${audioPlaying ? 'active' : ''}`}
          onClick={handleToggleAudio}
          aria-label={audioPlaying ? 'Mute audio' : 'Play ambient audio'}
          title={audioPlaying ? 'Mute audio' : 'Play ambient audio'}
        >
          <SoundIcon active={audioPlaying} />
        </button>
      </header>

      {/* Subtle Bottom-Right Camera Focus Switcher */}
      <div className="camera-bar" role="group" aria-label="Camera views">
        {CAMERA_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className={`camera-btn ${cameraPreset === preset.id ? 'active' : ''}`}
            onClick={() => setCameraPreset(preset.id)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Prominent On-Load Hero Card (Docked bottom-left so the 3D desk & posters stay visible) */}
      {!activeSection && !heroCollapsed && (
        <section className="hero-card" aria-label="Introduction">
          <button
            type="button"
            className="hero-minimize"
            onClick={() => setHeroCollapsed(true)}
            aria-label="Minimize intro card"
            title="Hide card to view desk"
          >
            <CloseIcon />
          </button>

          <div className="hero-identity">
            <img
              src={PROFILE.avatar}
              alt={PROFILE.name}
              className="hero-avatar"
            />
            <div>
              <div className="hero-name-row">
                <h1 className="hero-name">{PROFILE.name}</h1>
                <span className="hero-loc">{PROFILE.location}</span>
              </div>
              <div className="hero-headline">{PROFILE.headline}</div>
            </div>
          </div>

          <p className="hero-pitch">{PROFILE.sellerPitch}</p>

          <div className="hero-actions">
            <button
              type="button"
              className="hero-cta-primary"
              onClick={() => setActiveSection('projects')}
            >
              Work
            </button>
            <button
              type="button"
              className="hero-cta-secondary"
              onClick={() => setActiveSection('about')}
            >
              About
            </button>
            <a
              href={PROFILE.links.linkedin}
              target="_blank"
              rel="noreferrer noopener"
              className="hero-cta-secondary"
            >
              <LinkedinIcon />
              <span>LinkedIn</span>
            </a>
            {PROFILE.links.email && (
              <button
                type="button"
                className="hero-cta-secondary"
                onClick={handleCopyEmail}
              >
                {emailCopied ? <CheckIcon /> : <MailIcon />}
                <span>{emailCopied ? 'Copied' : 'Email'}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Editorial Detail Panel */}
      {activeSection && (
        <aside className="panel" aria-label={activeSection}>
          <div className="panel-header">
            <h2 className="panel-title">
              {SECTIONS.find((s) => s.id === activeSection)?.label}
            </h2>
            <button
              type="button"
              className="close-btn"
              onClick={() => setActiveSection(null)}
              aria-label="Close"
            >
              <CloseIcon />
            </button>
          </div>

          {activeSection === 'about' && (
            <div className="panel-content">
              <div className="profile-row">
                <img
                  src={PROFILE.avatar}
                  alt={PROFILE.name}
                  className="profile-avatar"
                />
                <div>
                  <div className="profile-name">{PROFILE.name}</div>
                  <div className="profile-sub">{PROFILE.headline}</div>
                  <div className="profile-sub">{PROFILE.location}</div>
                </div>
              </div>

              <div className="panel-section-block">
                <div className="section-eyebrow">Now</div>
                <p className="now-text">{PROFILE.now}</p>
              </div>

              <div className="panel-section-block">
                <div className="section-eyebrow">Experience</div>
                <div className="exp-list">
                  {PROFILE.experience.map((item) => (
                    <div key={item.company} className="exp-item">
                      <div className="exp-top">
                        <span className="exp-company">{item.company}</span>
                        <span className="exp-period">{item.period}</span>
                      </div>
                      <div className="exp-role">{item.role}</div>
                      <p className="exp-summary">{item.summary}</p>
                    </div>
                  ))}
                </div>
              </div>

              {ARTICLES.length > 0 && (
                <div className="panel-section-block">
                  <div className="section-eyebrow">Writing</div>
                  {ARTICLES.map((article) => (
                    <a
                      key={article.id}
                      href={article.url}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="entry-card"
                    >
                      <div className="entry-top">
                        <span className="entry-title">{article.title}</span>
                        <ArrowUpRightIcon />
                      </div>
                      <div className="entry-meta">{article.venue}</div>
                    </a>
                  ))}
                </div>
              )}

              {PROFILE.education && (
                <div className="panel-section-block">
                  <div className="section-eyebrow">Education</div>
                  <p className="edu-text">{PROFILE.education}</p>
                </div>
              )}

              <div className="contact-links">
                <a
                  href={PROFILE.links.linkedin}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="contact-row"
                >
                  <LinkedinIcon />
                  <span>linkedin.com/in/jpggvilaca</span>
                  <ArrowUpRightIcon />
                </a>
                <a
                  href={PROFILE.links.github}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="contact-row"
                >
                  <GithubIcon />
                  <span>github.com/jpggvilaca</span>
                  <ArrowUpRightIcon />
                </a>
                {PROFILE.links.email && (
                  <button
                    type="button"
                    className="contact-row contact-btn"
                    onClick={handleCopyEmail}
                  >
                    {emailCopied ? <CheckIcon /> : <MailIcon />}
                    <span>
                      {emailCopied
                        ? 'Email copied to clipboard'
                        : PROFILE.links.email}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {activeSection === 'projects' && (
            <div className="panel-content">
              <div className="section-eyebrow">Featured Open Source</div>
              <div className="card-stack">
                {FEATURED_WORK.map((work) => (
                  <a
                    key={work.id}
                    href={work.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="entry-card featured-card"
                  >
                    <div className="entry-top">
                      <span className="entry-title">{work.title}</span>
                      <ArrowUpRightIcon />
                    </div>
                    <div className="entry-role">{work.role}</div>
                    <div className="entry-meta">{work.stack}</div>
                    <p className="entry-desc">{work.description}</p>
                  </a>
                ))}
              </div>

              <div className="section-eyebrow section-eyebrow-spaced">
                Selected Open Source
              </div>
              <div className="card-stack">
                {PROJECTS.map((project) => (
                  <a
                    key={project.id}
                    href={project.url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="entry-card"
                  >
                    <div className="entry-top">
                      <span className="entry-title">{project.title}</span>
                      <ArrowUpRightIcon />
                    </div>
                    <div className="entry-meta">{project.stack}</div>
                    <p className="entry-desc">{project.description}</p>
                  </a>
                ))}

                <a
                  href={PROFILE.links.repositories}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="entry-card archive-card"
                >
                  <div className="entry-top">
                    <span className="entry-title">More on GitHub</span>
                    <ArrowUpRightIcon />
                  </div>
                  <p className="entry-desc">
                    Browse all public repositories and experiments.
                  </p>
                </a>
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  );
};

export default App;
