import React from 'react';
import { useCms } from '../data/CmsContext';
import TeamCard from './TeamCard';

export default function Team() {
  const { data } = useCms();
  const { team } = data;


  return (
    <section id="team" className="team">
      <div className="container">
        <h2 className="section-title">Our Team</h2>
        <p className="section-subtitle">Experts dedicated to your success</p>

        <div className="row g-4 stagger" id="team-list">
          {team.map((member, idx) => (
            <div className="col-lg-4 col-md-6" key={idx}>
              <TeamCard member={member} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
