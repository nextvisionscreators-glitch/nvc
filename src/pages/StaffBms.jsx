import React from 'react';
import { useSeo } from '../lib/useSeo';
import '../styles/staff-bms.css';

const BMS_URL = 'https://script.google.com/macros/s/AKfycbyUNvlkAXnRcDlw6uIBV5xwrfg0SQJ1fVx92appYZpepjB1--EmC_6ANLQcieqylx3Q/exec';

export default function StaffBms() {
  useSeo({
    title: 'Staff Workspace',
    description: 'Next Vision Creators staff workspace.',
    canonical: '/portal/staff',
    robots: 'noindex, nofollow',
    siteName: 'Next Vision Creators',
  });

  return (
    <div className="staff-bms-page">
      <div className="staff-bms-heading">
        <div>
          <span className="staff-bms-eyebrow">Staff portal</span>
          <h1>NVC Business Suite</h1>
        </div>
        <a href={BMS_URL} target="_blank" rel="noopener noreferrer" className="staff-bms-external">
          Open directly <i className="fas fa-arrow-up-right-from-square" aria-hidden="true" />
        </a>
      </div>
      <iframe
        title="NVC Business Suite staff sign in"
        src={BMS_URL}
        className="staff-bms-frame"
        loading="eager"
      />
      <p className="staff-bms-help">If the sign-in screen does not load, use “Open directly” above.</p>
    </div>
  );
}
