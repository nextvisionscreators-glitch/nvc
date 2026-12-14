import React, { useState } from 'react';
import About from '../components/About';
import Footer from '../components/Footer';
import { useCms } from '../data/CmsContext';
import { useSeo } from '../lib/useSeo';
import '../styles/Home.css';
import '../styles/team.css';
import '../styles/about-page.css';

const initials = (name) => name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
const hasPhoto = (member) => Boolean(member.image) && !/zainab|fatima|labiba|logo/i.test(member.image);

export default function AboutPage() {
  const { data } = useCms();
  const team = data.team || [];
  const [activeMember, setActiveMember] = useState(0);
  useSeo({ title: 'About Us & Our Team | Next Vision Creators', description: 'Meet the people behind Next Vision Creators and see how we build software, design, content, and digital campaigns.', siteName: 'Next Vision Creators' });

  return (
    <div className="page-shell about-page">
      <About />
      <section id="team" className="about-team-section" aria-labelledby="about-team-title">
        <div className="container">
          <div className="section-header-wrap text-center mb-5">
            <div className="service-section-pill">The People Behind the Work</div>
            <h2 id="about-team-title" className="section-title">Meet Our Team</h2>
            <p className="section-subtitle">The specialists behind our software, design, video, and marketing work.</p>
          </div>
          {team.length > 0 && <div className="about-team-panel">
            <div className="about-team-stage">
              <div className="about-team-copy" key={team[activeMember].name}>
                <span className="about-team-kicker">Meet the team</span>
                <span className="about-team-accent" aria-hidden="true" />
                <h3>{team[activeMember].name}</h3>
                <p className="about-team-role">{team[activeMember].role}</p>
                <p className="about-team-bio">{team[activeMember].bio}</p>
              </div>
              <div className="about-team-portrait" key={`${team[activeMember].name}-portrait`}>
                {hasPhoto(team[activeMember]) ? <img src={encodeURI(team[activeMember].image)} alt={team[activeMember].name} /> : <span className="about-team-monogram" role="img" aria-label={`${team[activeMember].name}, photograph unavailable`}>{initials(team[activeMember].name)}</span>}
              </div>
              <button type="button" className="about-team-arrow about-team-prev" onClick={() => setActiveMember((activeMember - 1 + team.length) % team.length)} aria-label="Previous team member">‹</button>
              <button type="button" className="about-team-arrow about-team-next" onClick={() => setActiveMember((activeMember + 1) % team.length)} aria-label="Next team member">›</button>
            </div>
            <div className="about-team-strip" aria-label="Choose team member">
              {team.map((member, index) => <button type="button" key={member.id || member.name || index} aria-current={activeMember === index ? 'true' : undefined} onClick={() => setActiveMember(index)}>
                <span className="about-team-thumb">{hasPhoto(member) ? <img src={encodeURI(member.image)} alt="" loading="lazy" /> : initials(member.name)}</span>
                <strong>{member.name}</strong><small>{member.role}</small>
              </button>)}
            </div>
          </div>}
        </div>
      </section>
      <Footer />
    </div>
  );
}
