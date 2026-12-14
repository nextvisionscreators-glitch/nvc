import React, { useState } from 'react';
import About from '../components/About';
import TeamCard from '../components/TeamCard';
import Footer from '../components/Footer';
import { useCms } from '../data/CmsContext';
import { useSeo } from '../lib/useSeo';
import '../styles/Home.css';
import '../styles/team.css';
import '../styles/about-page.css';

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
          {team.length > 0 && <div className="about-team-showcase">
            <button type="button" className="about-team-arrow" onClick={() => setActiveMember((activeMember - 1 + team.length) % team.length)} aria-label="Previous team member">‹</button>
            <div className="about-team-feature"><TeamCard member={team[activeMember]} /></div>
            <button type="button" className="about-team-arrow" onClick={() => setActiveMember((activeMember + 1) % team.length)} aria-label="Next team member">›</button>
            <div className="about-team-strip" aria-label="Choose team member">
              {team.map((member, index) => <button type="button" key={member.id || member.name || index} aria-current={activeMember === index ? 'true' : undefined} onClick={() => setActiveMember(index)}>{member.name}</button>)}
            </div>
          </div>}
        </div>
      </section>
      <Footer />
    </div>
  );
}
