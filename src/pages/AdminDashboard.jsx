import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCms } from '../data/CmsContext';
import { api, auth, getUser, hasPermission } from '../lib/api';
import AdminShell from '../features/admin/AdminShell';
import { firstAllowedTab, mayOpen } from '../features/admin/nav';
import Dashboard from '../features/admin/screens/Dashboard';
import Bookings from '../features/admin/screens/Bookings';
import Appointments from '../features/admin/screens/Appointments';
import Leads from '../features/admin/screens/Leads';
import Messages from '../features/admin/screens/Messages';
import Customers from '../features/admin/screens/Customers';
import Products from '../features/admin/screens/Products';
import Brands from '../features/admin/screens/Brands';
import Expenses from '../features/admin/screens/Expenses';
import MediaLibrary from '../features/admin/screens/MediaLibrary';
import Invoices from '../features/admin/screens/Invoices';
import ContentListTab from '../features/admin/content/ContentListTab';
import MerchandiseInquiries from '../features/admin/screens/MerchandiseInquiries';
import MerchandiseCms from '../features/admin/screens/MerchandiseCms';
import { CONTENT_TABS } from '../features/admin/content/contentTabs';
import '../styles/Admin.css';
import '../styles/admin-shell.css';
import '../styles/invoice-print.css';

export default function AdminDashboard() {
  const { data, saveChanged, resetCache, saving } = useCms();
  const navigate = useNavigate();
  const currentUser = getUser();

  // Non-blocking status banner. Replaces the old alert()/silent-catch pairs so
  // a failed save is visible instead of being reported as success.
  const [toast, setToast] = useState(null);
  const notify = (kind, text) => {
    setToast({ kind, text });
    window.clearTimeout(notify._t);
    notify._t = window.setTimeout(() => setToast(null), kind === 'error' ? 9000 : 4000);
  };

  const EDITABLE_KEYS = ['general', 'hero', 'about', 'services', 'courses', 'pricing',
    'counters', 'portfolio', 'shorts', 'testimonials', 'team', 'socials', 'posts',
    'caseStudies', 'availability', 'products', 'brands',
    'merchandisePage', 'merchandisePackages', 'merchandiseCategories', 'merchandiseProducts'];

  // Adapter kept so the existing tab code can stay unchanged while the data
  // layer moved to the API. Errors surface; they are no longer swallowed.
  const updateData = async (next) => {
    try {
      const result = await saveChanged(next, EDITABLE_KEYS);
      if (result.unchanged) return true;
      if (result.failed.length) {
        notify('error',
          `Could not save: ${result.failed.map((f) => f.key).join(', ')}. ` +
          `${result.failed[0].error?.message || ''} Those sections were rolled back.`);
        return false;
      }
      notify('success', `Saved ${result.saved.length} section${result.saved.length === 1 ? '' : 's'}.`);
      return true;
    } catch (err) {
      notify('error', err?.message || 'Save failed.');
      return false;
    }
  };

  const handleLogout = () => {
    if (window.confirm('Do you want to log out and lock your CMS session?')) {
      auth.logout().finally(() => navigate('/admin/login', { replace: true }));
    }
  };
  
  // Tab state
  const [activeTab, setActiveTab] = useState(() => (mayOpen('dashboard') ? 'dashboard' : firstAllowedTab()));
  const [navOpen, setNavOpen] = useState(false); // mobile sidebar drawer
  
  // Local editable content data state
  const [siteData, setSiteData] = useState(() => JSON.parse(JSON.stringify(data)));
  
  // Client, Student & Admin Portal States
  const [clients, setClients] = useState(() => siteData.clients || data.clients || []);
  const [students, setStudents] = useState(() => siteData.students || data.students || []);
  const [admins, setAdmins] = useState(() => siteData.admins || [
    {
      id: "ADM-815",
      name: "Talal Ahmad (Super Admin)",
      email: "nextvisionscreators@talal.com",
      passwordHash: "$2b$10$r4vVZFGwpkZ7wBqpxrAgleK5ME2GmTbgBHlx7jWIV2YPgOqTnlnum",
      role: "admin",
      createdAt: "2026-08-24T00:00:00.000Z"
    }
  ]);
  const [integrations, setIntegrations] = useState(() => ({
    googleSheetsUrl: data?.integrations?.googleSheetsUrl || '',
    whatsappAlertNumber: data?.integrations?.whatsappAlertNumber || '923316996815',
    emailAlertAddress: data?.integrations?.emailAlertAddress || 'nextvisionscreators@gmail.com',
    emailjsServiceId: data?.integrations?.emailjsServiceId || 'service_z32jhff',
    emailjsTemplateId: data?.integrations?.emailjsTemplateId || 'template_9gp8ibt',
    emailjsPublicKey: data?.integrations?.emailjsPublicKey || 'LNmbwvDQgt1xHywqs',
    googleAnalyticsId: data?.integrations?.googleAnalyticsId || '',
    googleTagManagerId: data?.integrations?.googleTagManagerId || '',
    metaPixelId: data?.integrations?.metaPixelId || '',
    tiktokPixelId: data?.integrations?.tiktokPixelId || '',
    linkedinPartnerId: data?.integrations?.linkedinPartnerId || '',
    pinterestTagId: data?.integrations?.pinterestTagId || '',
    googleSearchConsoleVerification: data?.integrations?.googleSearchConsoleVerification || '',
    bingVerification: data?.integrations?.bingVerification || '',
    tawkToPropertyId: data?.integrations?.tawkToPropertyId || '',
    stripePublishableKey: data?.integrations?.stripePublishableKey || '',
    paypalClientId: data?.integrations?.paypalClientId || '',
    customWebhookUrl: data?.integrations?.customWebhookUrl || '',
    webhookSecret: data?.integrations?.webhookSecret || '',
  }));
  
  // Status state
  const isConnected = true;
  
  // Form modal states
  const [modalType, setModalType] = useState(null); // 'service' | 'course' | 'portfolio' | 'testimonial' | 'team' | 'client' | 'student' | 'admin' | 'blog' | null
  const [editingIndex, setEditingIndex] = useState(null); // index or ID of item being edited, or null for new
  
  // Modal form states
  const [serviceForm, setServiceForm] = useState({ title: '', icon: 'fas fa-video', text: '' });
  const [courseForm, setCourseForm] = useState({ title: '', image: '', text: '' });
  const [portfolioForm, setPortfolioForm] = useState({
    title: '',
    projectName: '',
    category: 'video',
    industryCategory: '',
    badge: 'Live project',
    description: '',
    features: '',
    liveUrl: '',
    caseStudySlug: '',
    image: '',
    logo: ''
  });
  const [shortForm, setShortForm] = useState({ title: '', videoId: '', thumbnail: '' });
  const [testimonialForm, setTestimonialForm] = useState({ author: '', role: '', image: '', text: '' });
  const [teamForm, setTeamForm] = useState({
    name: '',
    role: '',
    image: '',
    bio: '',
    social: { facebook: '#', twitter: '#', linkedin: '#' }
  });

  const [blogForm, setBlogForm] = useState({
    id: '',
    title: '',
    slug: '',
    category: 'YouTube',
    author: 'Talal Ahmad',
    date: '',
    readTime: '5 min read',
    image: '',
    excerpt: '',
    content: '',
    tags: 'YouTube, Growth, SEO'
  });

  const [caseStudyForm, setCaseStudyForm] = useState({
    id: '',
    title: '',
    slug: '',
    client_name: '',
    client_designation: '',
    service_category: 'Digital Marketing & SEO',
    cover_gradient: 'maroon-indigo',
    summary: '',
    challenge_text: '',
    solution_text: '',
    metrics_before_after: [
      { metric_name: 'Monthly Revenue', before_val: '$10K', after_val: '$45K', growth_percentage: '+350%' }
    ],
    strategy_highlights: [''],
    testimonial_quote: '',
    testimonial_author: '',
    testimonial_rating: 5,
    liveUrl: '',
    dashboard_image: '',
    logo_image: '',
    is_published: true
  });

  const [adminForm, setAdminForm] = useState({
    id: '',
    name: '',
    email: '',
    password: '',
    role: 'admin'
  });
  
  const [clientForm, setClientForm] = useState({
    id: '',
    name: '',
    email: '',
    projectTitle: '',
    status: 'In Progress',
    milestones: 'Briefing:Done, Design:In Progress, Testing:Pending',
    deadline: '',
    totalFee: '$1000',
    amountPaid: '$0',
    paymentStatus: 'Unpaid',
    receiptImage: ''
  });
  
  const [studentForm, setStudentForm] = useState({
    id: '',
    name: '',
    email: '',
    courseTitle: '',
    progress: 0,
    startDate: '',
    endDate: '',
    classLink: '',
    certificateUrl: '',
    totalFee: '$150',
    amountPaid: '$0',
    feeStatus: 'Unpaid',
    receiptImage: ''
  });

  const [verifyingReceipt, setVerifyingReceipt] = useState(null); // client or student object

  // Keep local siteData in sync if context data changes externally
  useEffect(() => {
    setSiteData(JSON.parse(JSON.stringify(data)));
    if (data.admins && data.admins.length > 0) setAdmins(data.admins);
    if (data.clients && data.clients.length > 0) setClients(data.clients);
    if (data.students && data.students.length > 0) setStudents(data.students);
  }, [data]);

  // Load clients, students, and integrations from backend API / local cache
  const loadPortalData = () => {
    // 1. Check local cache first
    try {
      const cmsLocal = JSON.parse(localStorage.getItem('nvc_cms_data') || '{}');
      if (cmsLocal.admins && cmsLocal.admins.length > 0) setAdmins(cmsLocal.admins);
      if (cmsLocal.clients && cmsLocal.clients.length > 0) setClients(cmsLocal.clients);
      if (cmsLocal.students && cmsLocal.students.length > 0) setStudents(cmsLocal.students);
    } catch (e) {}

    // 2. Fetch from server if available
    
    api.get('/api/v1/admin/dashboard')
      .then((payload) => {
        if (payload) {
          payload = { data: payload };
          if (payload.data.clients && payload.data.clients.length > 0) {
            setClients(payload.data.clients);
            setSiteData(prev => ({ ...prev, clients: payload.data.clients }));
          }
          if (payload.data.students && payload.data.students.length > 0) {
            setStudents(payload.data.students);
            setSiteData(prev => ({ ...prev, students: payload.data.students }));
          }
          if (payload.data.admins && payload.data.admins.length > 0) setAdmins(payload.data.admins);
          if (payload.data.integrations) setIntegrations(payload.data.integrations);
        }
      })
      .catch(() => {
        // Standalone or local mode active
      });
  };

  useEffect(() => {
    loadPortalData();
  }, []);

  const onGoToHome = () => {
    navigate('/');
  };

  // Tab Details
  const getTabDetails = () => {
    switch (activeTab) {
      case 'dashboard':
        return {
          title: 'CMS Dashboard',
          desc: 'Manage your React application settings, view stats, and save configurations.'
        };
      case 'admins':
        return {
          title: 'Admins & Team Access',
          desc: 'Manage admin credentials, share CMS access with team members, and configure roles.'
        };
      case 'general':
        return {
          title: 'General Settings & SEO',
          desc: 'Edit your brand email, phone, location, SEO title, and meta tags.'
        };
      case 'hero-about':
        return {
          title: 'Hero & About Us',
          desc: 'Update page headers, main sections text, and mission statements.'
        };
      case 'merchandise':
        return {
          title: 'Branded Merchandise CMS',
          desc: 'Manage service page copy, package pricing tiers, catalog categories, specs, and products.'
        };
      case 'merchandise-inquiries':
        return {
          title: 'Merchandise Quotes & Pipeline',
          desc: 'Manage branded merchandise inquiries, review package builds, track supplier costs, and advance fulfillment stages.'
        };
      case 'services':
        return {
          title: 'Services Grid',
          desc: 'Manage the list of services you offer to your clients.'
        };
      case 'courses':
        return {
          title: 'Courses & Training',
          desc: 'Manage information about courses and academies you teach.'
        };
      case 'pricing':
        return {
          title: 'Pricing Plans',
          desc: 'Configure plans pricing, description, and list features.'
        };
      case 'portfolio':
        return {
          title: 'Portfolio Showcase',
          desc: 'Add, edit, and organize media showcase portfolio items.'
        };
      case 'testimonials':
        return {
          title: 'Client Testimonials',
          desc: 'Add reviews and comments from satisfied clients.'
        };
      case 'team':
        return {
          title: 'Team Members',
          desc: 'Update bios, avatars, and descriptions for staff members.'
        };
      case 'blogs':
        return {
          title: 'Blog Articles & Content',
          desc: 'Create, update, and manage articles, tutorials, categories, and tags published on the NVC Blog.'
        };
      case 'case-studies':
        return {
          title: 'Case Studies Manager',
          desc: 'Create, edit, and publish high-converting client success stories and before/after metrics.'
        };
      case 'clients':
        return {
          title: 'Client Portals',
          desc: 'Administer client projects, view payment status, and track milestones.'
        };
      case 'students':
        return {
          title: 'Student Portals',
          desc: 'Manage academy enrollments, schedules, module progress, and issue certificates.'
        };
      case 'invoices':
        return {
          title: 'Invoices',
          desc: 'Create invoices from your services and products, then print or save them as PDF.'
        };
      case 'integrations':
        return {
          title: 'Integrations & Webhooks',
          desc: 'Configure Google Sheets API webhooks, WhatsApp targets, and email alert addresses.'
        };
      default:
        return { title: 'CMS Control Center', desc: '' };
    }
  };

  // General field handlers
  const handleGeneralChange = (section, field, value) => {
    setSiteData((prev) => {
      const copy = { ...prev };
      copy[section][field] = value;
      return copy;
    });
  };

  // Plan featured toggler
  const handlePlanFeatured = (idx, isFeatured) => {
    setSiteData((prev) => {
      const copy = { ...prev };
      copy.pricing = copy.pricing.map((plan, pIdx) => ({
        ...plan,
        featured: pIdx === idx ? isFeatured : false
      }));
      return copy;
    });
  };

  /**
   * Pricing plans are a normal collection, not three fixed slots.
   * A new plan copies the feature checklist of the first existing plan so the
   * comparison rows stay aligned down the pricing table; an empty catalogue
   * falls back to a single blank row.
   */
  const handleAddPlan = () => {
    setSiteData((prev) => {
      const existing = prev.pricing || [];
      const template = existing[0]?.features?.map((f) => ({ name: f.name, included: false }))
        || [{ name: 'New feature', included: true }];
      return {
        ...prev,
        pricing: [...existing, {
          name: 'New Plan',
          description: 'Describe who this plan is for',
          price: '$0',
          original: '',
          period: '/month',
          featured: false,
          features: template,
          complimentary: [],
          notes: [],
        }],
      };
    });
    notify('success', 'Plan added. Edit the details, then Save changes.');
  };

  const handleDeletePlan = (planIdx) => {
    const plan = siteData.pricing?.[planIdx];
    if (!window.confirm(`Delete the "${plan?.name || 'this'}" plan? This cannot be undone.`)) return;
    setSiteData((prev) => ({
      ...prev,
      pricing: (prev.pricing || []).filter((_, i) => i !== planIdx),
    }));
    notify('success', 'Plan removed. Remember to Save changes.');
  };

  /** Add one comparison row to every plan, so the columns stay aligned. */
  const handleAddPlanFeature = () => {
    setSiteData((prev) => ({
      ...prev,
      pricing: (prev.pricing || []).map((plan) => ({
        ...plan,
        features: [...(plan.features || []), { name: 'New feature', included: false }],
      })),
    }));
  };

  const handleRemovePlanFeature = (featIdx) => {
    setSiteData((prev) => ({
      ...prev,
      pricing: (prev.pricing || []).map((plan) => ({
        ...plan,
        features: (plan.features || []).filter((_, i) => i !== featIdx),
      })),
    }));
  };

  // Plan field changes
  const handlePlanChange = (planIdx, field, value) => {
    setSiteData((prev) => ({
      ...prev,
      pricing: prev.pricing.map((plan, index) =>
        index === planIdx ? { ...plan, [field]: value } : plan
      ),
    }));
  };

  // Plan feature checklist changes
  const handlePlanFeatureChecklistChange = (planIdx, featIdx, field, value) => {
    setSiteData((prev) => ({
      ...prev,
      pricing: prev.pricing.map((plan, index) =>
        index === planIdx ? {
          ...plan,
          features: plan.features.map((feature, featureIndex) =>
            featureIndex === featIdx ? { ...feature, [field]: value } : feature
          ),
        } : plan
      ),
    }));
  };

  // Report success only after the content API confirms the save.
  const handleSaveChanges = async () => {
    await updateData(siteData);
  };

  // Export current config as downloaded JS/JSON file
  const handleDownloadConfig = () => {
    const configStr = `export const initialCmsData = ${JSON.stringify(siteData, null, 2)};`;
    const blob = new Blob([configStr], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cmsData.js';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Restores website to initial cmsData values
  const handleResetSite = () => {
    if (window.confirm('Are you sure you want to discard all changes and reset to defaults?')) {
      resetCache();
      notify('success', 'Site data reset to defaults.');
    }
  };

  // CRUD for arrays
  const openModal = (type, index = null) => {
    setModalType(type);
    setEditingIndex(index);

    if (type === 'service') {
      if (index !== null) setServiceForm({ ...siteData.services[index] });
      else setServiceForm({ title: '', icon: 'fas fa-video', text: '' });
    } else if (type === 'course') {
      if (index !== null) setCourseForm({ ...siteData.courses[index] });
      else setCourseForm({ title: '', image: '', text: '' });
    } else if (type === 'portfolio') {
      if (index !== null) {
        const item = siteData.portfolio[index] || {};
        setPortfolioForm({
          title: item.title || '',
          projectName: item.projectName || item.title || '',
          category: item.category || 'video',
          industryCategory: item.industryCategory || '',
          badge: item.badge || 'Live project',
          description: item.description || '',
          features: Array.isArray(item.features) ? item.features.join('\n') : (item.features || ''),
          liveUrl: item.liveUrl || '',
          caseStudySlug: item.caseStudySlug || '',
          image: item.image || '',
          logo: item.logo || ''
        });
      } else {
        setPortfolioForm({
          title: '',
          projectName: '',
          category: 'bms',
          industryCategory: '',
          badge: 'Live project',
          description: '',
          features: '',
          liveUrl: '',
          caseStudySlug: '',
          image: '',
          logo: ''
        });
      }
    } else if (type === 'short') {
      if (index !== null) setShortForm({ title: '', videoId: '', thumbnail: '', ...(siteData.shorts?.[index] || {}) });
      else setShortForm({ title: '', videoId: '', thumbnail: '' });
    } else if (type === 'testimonial') {
      if (index !== null) setTestimonialForm({ ...siteData.testimonials[index] });
      else setTestimonialForm({ author: '', role: '', image: '', text: '' });
    } else if (type === 'team') {
      if (index !== null) setTeamForm(JSON.parse(JSON.stringify(siteData.team[index])));
      else {
        setTeamForm({
          name: '',
          role: '',
          image: '',
          bio: '',
          social: { facebook: '#', twitter: '#', linkedin: '#' }
        });
      }
    } else if (type === 'blog') {
      if (index !== null) {
        const b = (siteData.posts || [])[index] || {};
        setBlogForm({
          id: b.id || Date.now(),
          title: b.title || '',
          slug: b.slug || '',
          category: b.category || 'YouTube',
          author: b.author || 'Talal Ahmad',
          date: b.date || '',
          readTime: b.readTime || '5 min read',
          image: b.image || '',
          excerpt: b.excerpt || '',
          content: b.content || '',
          tags: Array.isArray(b.tags) ? b.tags.join(', ') : (b.tags || '')
        });
      } else {
        const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
        setBlogForm({
          id: Date.now(),
          title: '',
          slug: '',
          category: 'YouTube',
          author: 'Talal Ahmad',
          date: today,
          readTime: '5 min read',
          image: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?w=800&h=500&fit=crop',
          excerpt: '',
          content: '',
          tags: 'YouTube, Growth, SEO'
        });
      }
    } else if (type === 'client') {
      if (index !== null) {
        const item = clients[index];
        const milestoneStr = (item.milestones || []).map(m => `${m.name}:${m.status}`).join(', ');
        setClientForm({ ...item, milestones: milestoneStr });
      } else {
        let nextClientId = 'CLI-101';
        const existingClientNums = (clients || []).map(c => {
          const m = (c.id || '').match(/CLI-(\d+)/i);
          return m ? parseInt(m[1], 10) : 0;
        }).filter(Boolean);
        if (existingClientNums.length > 0) {
          nextClientId = `CLI-${Math.max(...existingClientNums) + 1}`;
        }
        setClientForm({
          id: nextClientId,
          name: '',
          email: '',
          projectTitle: '',
          status: 'In Progress',
          milestones: 'Briefing:Done, Design:In Progress, Testing:Pending',
          deadline: new Date().toISOString().split('T')[0],
          totalFee: '$1200',
          amountPaid: '$0',
          paymentStatus: 'Unpaid',
          receiptImage: ''
        });
      }
    } else if (type === 'student') {
      if (index !== null) {
        setStudentForm({ ...students[index] });
      } else {
        let nextStudentId = 'STU-101';
        const existingStudentNums = (students || []).map(s => {
          const m = (s.id || '').match(/STU-(\d+)/i);
          return m ? parseInt(m[1], 10) : 0;
        }).filter(Boolean);
        if (existingStudentNums.length > 0) {
          nextStudentId = `STU-${Math.max(...existingStudentNums) + 1}`;
        }
        setStudentForm({
          id: nextStudentId,
          name: '',
          email: '',
          courseTitle: 'Video Editing',
          progress: 0,
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + 60*24*60*60*1000).toISOString().split('T')[0],
          classLink: 'https://meet.google.com/abc-defg-hij',
          certificateUrl: '',
          totalFee: '$150',
          amountPaid: '$0',
          feeStatus: 'Unpaid',
          receiptImage: ''
        });
      }
    } else if (type === 'caseStudy') {
      if (index !== null) {
        const item = siteData.caseStudies?.[index] || data.caseStudies?.[index];
        if (item) {
          setCaseStudyForm({
            id: item.id || '',
            title: item.title || '',
            slug: item.slug || '',
            client_name: item.client_name || '',
            client_designation: item.client_designation || '',
            service_category: item.service_category || 'Digital Marketing & SEO',
            cover_gradient: item.cover_gradient || 'maroon-indigo',
            summary: item.summary || '',
            challenge_text: item.challenge_text || '',
            solution_text: item.solution_text || '',
            metrics_before_after: item.metrics_before_after && item.metrics_before_after.length > 0
              ? JSON.parse(JSON.stringify(item.metrics_before_after))
              : [{ metric_name: 'Monthly Revenue', before_val: '$10K', after_val: '$45K', growth_percentage: '+350%' }],
            strategy_highlights: item.strategy_highlights && item.strategy_highlights.length > 0
              ? [...item.strategy_highlights]
              : [''],
            testimonial_quote: item.testimonial_quote || '',
            testimonial_author: item.testimonial_author || '',
            testimonial_rating: item.testimonial_rating || 5,
            liveUrl: item.liveUrl || '',
            dashboard_image: item.dashboard_image || '',
            logo_image: item.logo_image || '',
            is_published: item.is_published !== undefined ? item.is_published : true
          });
        }
      } else {
        setCaseStudyForm({
          id: `CS-${Date.now().toString().slice(-4)}`,
          title: '',
          slug: '',
          client_name: '',
          client_designation: '',
          service_category: 'Digital Marketing & SEO',
          cover_gradient: 'maroon-indigo',
          summary: '',
          challenge_text: '',
          solution_text: '',
          metrics_before_after: [
            { metric_name: 'Monthly Revenue', before_val: '$10K', after_val: '$45K', growth_percentage: '+350%' },
            { metric_name: 'Ad ROAS', before_val: '1.5x', after_val: '4.8x', growth_percentage: '+220%' }
          ],
          strategy_highlights: ['Direct-to-WhatsApp conversion funnel'],
          testimonial_quote: '',
          testimonial_author: '',
          testimonial_rating: 5,
          liveUrl: '',
          dashboard_image: '',
          logo_image: '',
          is_published: true
        });
      }
    } else if (type === 'admin') {
      if (index !== null) {
        setAdminForm({ ...admins[index], password: '' });
      } else {
        setAdminForm({
          id: `ADM-${Date.now().toString().slice(-4)}`,
          name: '',
          email: '',
          password: '',
          role: 'admin'
        });
      }
    }
  };

  const closeModal = () => {
    setModalType(null);
    setEditingIndex(null);
  };

  const submitModalForm = () => {
    
    if (modalType === 'client') {
      const parsedMilestones = typeof clientForm.milestones === 'string'
        ? clientForm.milestones
          .split(',')
          .map(pair => {
            const [name, status] = pair.split(':');
            return { name: name?.trim() || 'Milestone', status: status?.trim() || 'Pending' };
          })
        : (clientForm.milestones || []);
      
      const clientBody = { ...clientForm, milestones: parsedMilestones };
      
      let updatedClients;
      if (editingIndex !== null) {
        updatedClients = [...clients];
        updatedClients[editingIndex] = clientBody;
      } else {
        updatedClients = [clientBody, ...clients];
      }
      
      setClients(updatedClients);
      setSiteData((prev) => {
        const copy = { ...prev, clients: updatedClients };
        updateData(copy);
        return copy;
      });

      const method = editingIndex !== null ? 'PUT' : 'POST';
      const url = editingIndex !== null ? `/api/v1/admin/clients/${encodeURIComponent(clientForm.id)}` : '/api/v1/admin/clients';
      
      if (getUser()) {
        (method === 'PUT' ? api.put(url, clientBody) : api.post(url, clientBody)).catch((e) => notify('error', e?.message || 'Server save failed.'));
      }
      
      notify('success', `Client project saved successfully!\nAssigned ID: ${clientBody.id}\n(The client can log in with this ID or their email)`);
      closeModal();
      return;
    }

    if (modalType === 'student') {
      const studentBody = { ...studentForm };
      
      let updatedStudents;
      if (editingIndex !== null) {
        updatedStudents = [...students];
        updatedStudents[editingIndex] = studentBody;
      } else {
        updatedStudents = [studentBody, ...students];
      }
      
      setStudents(updatedStudents);
      setSiteData((prev) => {
        const copy = { ...prev, students: updatedStudents };
        updateData(copy);
        return copy;
      });

      const method = editingIndex !== null ? 'PUT' : 'POST';
      const url = editingIndex !== null ? `/api/v1/admin/students/${encodeURIComponent(studentForm.id)}` : '/api/v1/admin/students';
      
      if (getUser()) {
        (method === 'PUT' ? api.put(url, studentBody) : api.post(url, studentBody)).catch((e) => notify('error', e?.message || 'Server save failed.'));
      }
      
      notify('success', `Student enrolled successfully!\nAssigned ID: ${studentBody.id}\n(The student can log in with this ID or their email)`);
      closeModal();
      return;
    }

    if (modalType === 'caseStudy') {
      const slugVal = caseStudyForm.slug?.trim() || caseStudyForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const studyToSave = {
        ...caseStudyForm,
        id: caseStudyForm.id || `CS-${Date.now().toString().slice(-4)}`,
        slug: slugVal || `case-study-${Date.now()}`,
        metrics_before_after: (caseStudyForm.metrics_before_after || []).filter(m => m && m.metric_name && m.metric_name.trim()),
        strategy_highlights: (caseStudyForm.strategy_highlights || []).filter(h => h && h.trim())
      };

      setSiteData((prev) => {
        const copy = { ...prev };
        copy.caseStudies = Array.isArray(copy.caseStudies) ? [...copy.caseStudies] : [];
        if (editingIndex !== null) {
          copy.caseStudies[editingIndex] = studyToSave;
        } else {
          copy.caseStudies.unshift(studyToSave);
        }
        updateData(copy);
        return copy;
      });

      if (getUser()) {
        const method = editingIndex !== null ? 'PUT' : 'POST';
        const url = editingIndex !== null ? `/api/v1/admin/case-studies/${encodeURIComponent(studyToSave.id)}` : '/api/v1/admin/case-studies';
        (method === 'PUT' ? api.put(url, studyToSave) : api.post(url, studyToSave)).catch((e) => notify('error', e?.message || 'Server save failed.'));
      }

      notify('success', `Case Study "${studyToSave.title}" saved successfully!`);
      closeModal();
      return;
    }

    if (modalType === 'blog') {
      const parsedTags = typeof blogForm.tags === 'string'
        ? blogForm.tags.split(',').map(t => t.trim().replace(/^#/, '')).filter(Boolean)
        : (blogForm.tags || []);
      
      const slug = blogForm.slug?.trim() || blogForm.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const blogToSave = {
        ...blogForm,
        id: blogForm.id || Date.now(),
        slug: slug || `post-${Date.now()}`,
        tags: parsedTags
      };
      
      setSiteData((prev) => {
        const copy = { ...prev };
        copy.posts = Array.isArray(copy.posts) ? [...copy.posts] : [];
        if (editingIndex !== null) {
          copy.posts[editingIndex] = blogToSave;
        } else {
          copy.posts.unshift(blogToSave);
        }
        updateData(copy);
        return copy;
      });

      notify('success', `Blog article "${blogToSave.title}" saved successfully!`);
      closeModal();
      return;
    }

    if (modalType === 'admin') {
      // Users are created and hashed on the SERVER. The browser never hashes a
      // password and never keeps a local copy of an account.
      const isEdit = editingIndex !== null;
      const body = {
        name: adminForm.name,
        email: adminForm.email,
        role: adminForm.role,
        ...(adminForm.password ? { password: adminForm.password } : {}),
      };
      const call = isEdit
        ? api.put(`/api/v1/admin/users/${adminForm.id}`, body)
        : api.post('/api/v1/admin/users', body);
      call
        .then(() => { notify('success', 'User saved.'); loadPortalData(); closeModal(); })
        .catch((err) => notify('error', err?.message || 'Could not save this user.'));
      return;
    }

    // CMS data structure edits
    setSiteData((prev) => {
      const copy = { ...prev };
      if (modalType === 'service') {
        if (editingIndex !== null) copy.services[editingIndex] = serviceForm;
        else copy.services.push(serviceForm);
      } else if (modalType === 'course') {
        if (editingIndex !== null) copy.courses[editingIndex] = courseForm;
        else copy.courses.push(courseForm);
      } else if (modalType === 'portfolio') {
        const processedFeatures = typeof portfolioForm.features === 'string'
          ? portfolioForm.features.split('\n').map((s) => s.trim()).filter(Boolean)
          : (portfolioForm.features || []);
        const itemToSave = {
          ...portfolioForm,
          features: processedFeatures
        };
        if (editingIndex !== null) copy.portfolio[editingIndex] = itemToSave;
        else copy.portfolio.push(itemToSave);
      } else if (modalType === 'short') {
        copy.shorts = Array.isArray(copy.shorts) ? [...copy.shorts] : [];
        if (editingIndex !== null) copy.shorts[editingIndex] = shortForm;
        else copy.shorts.push(shortForm);
      } else if (modalType === 'testimonial') {
        if (editingIndex !== null) copy.testimonials[editingIndex] = testimonialForm;
        else copy.testimonials.push(testimonialForm);
      } else if (modalType === 'team') {
        if (editingIndex !== null) copy.team[editingIndex] = teamForm;
        else copy.team.push(teamForm);
      }
      updateData(copy);
      return copy;
    });
    closeModal();
  };

  const deleteItem = (type, index) => {
    if (window.confirm(`Are you sure you want to delete this ${type}?`)) {
      
      if (type === 'admin') {
        const id = admins[index]?.id;
        api.del(`/api/v1/admin/users/${id}`)
          .then(() => { notify('success', 'User removed.'); loadPortalData(); })
          .catch((err) => notify('error', err?.message || 'Could not remove this user.'));
        return;
      }

      if (type === 'client') {
        const id = clients[index]?.id;
        const updatedClients = clients.filter((_, i) => i !== index);
        setClients(updatedClients);
        setSiteData(prev => {
          const copy = { ...prev, clients: updatedClients };
          updateData(copy);
          return copy;
        });
        if (getUser() && id) {
          api.del(`/api/v1/admin/clients/${encodeURIComponent(id)}`).catch((e) => notify('error', e?.message || 'Server delete failed.'));
        }
        return;
      }
      
      if (type === 'student') {
        const id = students[index]?.id;
        const updatedStudents = students.filter((_, i) => i !== index);
        setStudents(updatedStudents);
        setSiteData(prev => {
          const copy = { ...prev, students: updatedStudents };
          updateData(copy);
          return copy;
        });
        if (getUser() && id) {
          api.del(`/api/v1/admin/students/${encodeURIComponent(id)}`).catch((e) => notify('error', e?.message || 'Server delete failed.'));
        }
        return;
      }

      if (type === 'caseStudy') {
        const id = siteData.caseStudies?.[index]?.id;
        setSiteData((prev) => {
          const copy = { ...prev };
          copy.caseStudies = (copy.caseStudies || []).filter((_, i) => i !== index);
          updateData(copy);
          return copy;
        });
        if (getUser() && id) {
          api.del(`/api/v1/admin/case-studies/${encodeURIComponent(id)}`).catch((e) => notify('error', e?.message || 'Server delete failed.'));
        }
        return;
      }

      if (type === 'blog') {
        setSiteData((prev) => {
          const copy = { ...prev };
          copy.posts = (copy.posts || []).filter((_, i) => i !== index);
          updateData(copy);
          return copy;
        });
        return;
      }

      setSiteData((prev) => {
        const copy = { ...prev };
        if (type === 'service') copy.services.splice(index, 1);
        else if (type === 'course') copy.courses.splice(index, 1);
        else if (type === 'portfolio') copy.portfolio.splice(index, 1);
        else if (type === 'short') copy.shorts = (copy.shorts || []).filter((_, i) => i !== index);
        else if (type === 'testimonial') copy.testimonials.splice(index, 1);
        else if (type === 'team') copy.team.splice(index, 1);
        updateData(copy);
        return copy;
      });
    }
  };

  // Reorder an item within a CMS collection. direction: -1 moves it toward the
  // top of the list (rendered first on the site), +1 moves it down.
  const SECTION_KEY_BY_TYPE = {
    service: 'services',
    course: 'courses',
    portfolio: 'portfolio',
    short: 'shorts',
    testimonial: 'testimonials',
    team: 'team',
    blog: 'posts',
    caseStudy: 'caseStudies',
  };
  const moveItem = (type, index, direction) => {
    const key = SECTION_KEY_BY_TYPE[type];
    if (!key) return;
    setSiteData((prev) => {
      const list = Array.isArray(prev[key]) ? [...prev[key]] : [];
      const target = index + direction;
      if (target < 0 || target >= list.length) return prev;
      [list[index], list[target]] = [list[target], list[index]];
      const copy = { ...prev, [key]: list };
      updateData(copy);
      return copy;
    });
  };

  // Small up/down control used by every collection manager
  const reorderControls = (type, index, count) => (
    <div className="btn-group btn-group-sm me-1" role="group" aria-label="Reorder item">
      <button
        type="button"
        className="btn btn-outline-light"
        disabled={index === 0}
        onClick={() => moveItem(type, index, -1)}
        title="Move up"
      >
        <i className="fas fa-arrow-up"></i>
      </button>
      <button
        type="button"
        className="btn btn-outline-light"
        disabled={index >= count - 1}
        onClick={() => moveItem(type, index, 1)}
        title="Move down"
      >
        <i className="fas fa-arrow-down"></i>
      </button>
    </div>
  );

  // Case Study Helper methods
  const handleTogglePublishCaseStudy = (index) => {
    setSiteData((prev) => {
      const copy = { ...prev };
      copy.caseStudies = copy.caseStudies || [];
      if (copy.caseStudies[index]) {
        copy.caseStudies[index].is_published = !copy.caseStudies[index].is_published;
        const updated = copy.caseStudies[index];
        if (getUser() && updated.id) {
          api.put(`/api/v1/admin/case-studies/${encodeURIComponent(updated.id)}`, updated).catch((e) => notify('error', e?.message || 'Server save failed.'));
        }
      }
      updateData(copy);
      return copy;
    });
  };

  const handleAddMetricRow = () => {
    setCaseStudyForm(prev => ({
      ...prev,
      metrics_before_after: [
        ...(prev.metrics_before_after || []),
        { metric_name: '', before_val: '', after_val: '', growth_percentage: '' }
      ]
    }));
  };

  const handleRemoveMetricRow = (idx) => {
    setCaseStudyForm(prev => ({
      ...prev,
      metrics_before_after: (prev.metrics_before_after || []).filter((_, i) => i !== idx)
    }));
  };

  const handleMetricChange = (idx, field, val) => {
    setCaseStudyForm(prev => {
      const copy = [...(prev.metrics_before_after || [])];
      if (copy[idx]) {
        copy[idx] = { ...copy[idx], [field]: val };
      }
      return { ...prev, metrics_before_after: copy };
    });
  };

  const handleAddHighlight = () => {
    setCaseStudyForm(prev => ({
      ...prev,
      strategy_highlights: [...(prev.strategy_highlights || []), '']
    }));
  };

  const handleRemoveHighlight = (idx) => {
    setCaseStudyForm(prev => ({
      ...prev,
      strategy_highlights: (prev.strategy_highlights || []).filter((_, i) => i !== idx)
    }));
  };

  const handleHighlightChange = (idx, val) => {
    setCaseStudyForm(prev => {
      const copy = [...(prev.strategy_highlights || [])];
      copy[idx] = val;
      return { ...prev, strategy_highlights: copy };
    });
  };

  // Portal access codes — issue or reset, then show it so it can be shared.
  const resetAccessCode = (kind, record) => {
    const label = kind === 'clients' ? 'client' : 'student';
    if (!window.confirm(
      `Issue a new access code for ${record.name || record.id}?

` +
      `Their current code will stop working immediately and you will need to send them the new one.`
    )) return;
    api.post(`/api/v1/admin/${kind}/${encodeURIComponent(record.id)}/access-code`)
      .then((result) => {
        notify('success', `New ${label} code for ${record.id}: ${result.accessCode} — send this to them.`);
        loadPortalData();
      })
      .catch((err) => notify('error', err?.message || 'Could not issue a new access code.'));
  };

  // Receipt approvals
  const handleApproveReceipt = (item, type) => {
    const updateBody = type === 'client' 
      ? { paymentStatus: 'Paid', amountPaid: item.totalFee, receiptImage: '' }
      : { feeStatus: 'Paid', amountPaid: item.totalFee, receiptImage: '' };
    
    const url = type === 'client' 
      ? `/api/v1/admin/clients/${item.id}` 
      : `/api/v1/admin/students/${item.id}`;

    api.put(url, updateBody)
      .then(() => {
        notify('success', 'Receipt verified and payment approved.');
        setVerifyingReceipt(null);
        loadPortalData();
      })
      .catch((err) => notify('error', err?.message || 'Could not approve this transaction.'));
  };

  const handleSaveIntegrations = (e) => {
    e.preventDefault();
    api.put('/api/v1/admin/integrations', integrations)
      .then(() => notify('success', 'Integrations saved.'))
      .catch((err) => notify('error', err?.message || 'Could not save integrations.'));
  };

  const tabInfo = getTabDetails();

  return (
    <>
      {/* Save / error status. Replaces the old alert() + silent-catch pairs. */}
      {toast && (
        <div className={`admin-toast admin-toast-${toast.kind}`} role="status" aria-live="polite">
          <i className={`fas ${toast.kind === 'error' ? 'fa-triangle-exclamation' : 'fa-circle-check'}`} aria-hidden="true"></i>
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss">&times;</button>
        </div>
      )}
      {saving && <div className="admin-saving-bar" role="status"><span>Saving…</span></div>}

      <AdminShell
        active={activeTab}
        onNavigate={setActiveTab}
        title={tabInfo.title}
        subtitle={tabInfo.desc}
        connected={isConnected}
        onLogout={handleLogout}
        menuItems={[
          { label: 'Export content as cmsData.js', icon: 'fa-file-export', onClick: handleDownloadConfig },
          { label: 'Discard local changes', icon: 'fa-rotate-left', onClick: handleResetSite, tone: 'danger' },
        ]}
      >
        {/* Business screens. Each fetches its own data and enforces nothing —
            the server does that; these only decide what to draw. */}
        {activeTab === 'dashboard' && <Dashboard onNavigate={setActiveTab} />}
        {activeTab === 'bookings' && <Bookings />}
        {activeTab === 'appointments' && <Appointments />}
        {activeTab === 'leads' && <Leads />}
        {activeTab === 'merchandise-inquiries' && <MerchandiseInquiries />}
        {activeTab === 'messages' && <Messages />}
        {activeTab === 'customers' && <Customers />}
        {activeTab === 'products' && <Products />}
        {activeTab === 'brands' && <Brands />}
        {activeTab === 'expenses' && <Expenses />}
        {activeTab === 'media' && <MediaLibrary />}


        {/* Admins Tab */}
        {activeTab === 'admins' && (
          <div className="tab-panel active">
            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Admin Accounts &amp; Access Control</h4>
                <button className="btn-custom btn-custom-primary btn-sm" onClick={() => openModal('admin')}>
                  <i className="fas fa-plus"></i> Add New Admin
                </button>
              </div>
              <div className="table-responsive p-3">
                <table className="table table-dark table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Admin ID</th>
                      <th>Full Name</th>
                      <th>Email / Username</th>
                      <th>Role</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {admins.map((a, idx) => (
                      <tr key={idx}>
                        <td><code>{a.id || 'ADM-815'}</code></td>
                        <td>{a.name || 'Talal Ahmad'}</td>
                        <td>{a.email}</td>
                        <td>
                          <span className="badge bg-primary">{a.role || 'admin'}</span>
                        </td>
                        <td>
                          <button className="btn btn-sm btn-outline-light me-1" onClick={() => openModal('admin', idx)} title="Edit Admin">
                            <i className="fas fa-edit"></i>
                          </button>
                          {a.email !== 'nextvisionscreators@talal.com' && a.id !== 'ADM-815' && (
                            <button className="btn btn-sm btn-custom-danger" onClick={() => deleteItem('admin', idx)} title="Remove Access">
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Clients Tab */}
        {activeTab === 'clients' && (
          <div className="tab-panel active">
            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Client Portals &amp; Workflows</h4>
                <button className="btn-custom btn-custom-primary btn-sm" onClick={() => openModal('client')}>
                  <i className="fas fa-plus"></i> Add Client Project
                </button>
              </div>
              <div className="table-responsive p-3">
                <table className="table table-dark table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Client ID</th>
                      <th>Access Code</th>
                      <th>Client Name</th>
                      <th>Project Title</th>
                      <th>Status</th>
                      <th>Deadline</th>
                      <th>Payment</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clients.map((c, idx) => (
                      <tr key={idx}>
                        <td><code>{c.id}</code></td>
                        <td>
                          <div className="access-code-cell">
                            <code>{c.accessCode || '— none —'}</code>
                            {hasPermission('portal:access-codes') && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-light"
                                onClick={() => resetAccessCode('clients', c)}
                                title={c.accessCode ? 'Issue a new code' : 'Issue a code'}
                              >
                                <i className="fas fa-rotate"></i>
                              </button>
                            )}
                          </div>
                        </td>
                        <td>{c.name}<br/><small className="text-secondary">{c.email}</small></td>
                        <td>{c.projectTitle}</td>
                        <td>
                          <span className={`badge bg-${c.status === 'Completed' ? 'success' : 'primary'}`}>{c.status}</span>
                        </td>
                        <td>{c.deadline}</td>
                        <td>
                          <span className={`badge bg-${c.paymentStatus === 'Paid' ? 'success' : c.paymentStatus === 'Pending Verification' ? 'warning text-dark' : 'danger'}`}>{c.paymentStatus}</span>
                        </td>
                        <td>
                          <button className="btn btn-sm btn-outline-light me-1" onClick={() => openModal('client', idx)}>
                            <i className="fas fa-edit"></i>
                          </button>
                          <button className="btn btn-sm btn-custom-danger" onClick={() => deleteItem('client', idx)}>
                            <i className="fas fa-trash-alt"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Students Tab */}
        {activeTab === 'students' && (
          <div className="tab-panel active">
            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Academy Student Directory</h4>
                <button className="btn-custom btn-custom-primary btn-sm" onClick={() => openModal('student')}>
                  <i className="fas fa-plus"></i> Add New Student
                </button>
              </div>
              <div className="table-responsive p-3">
                <table className="table table-dark table-hover mb-0">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Access Code</th>
                      <th>Student Name</th>
                      <th>Enrolled Course</th>
                      <th>Progress</th>
                      <th>Fee Status</th>
                      <th>Cert Link</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((s, idx) => (
                      <tr key={idx}>
                        <td><code>{s.id}</code></td>
                        <td>
                          <div className="access-code-cell">
                            <code>{s.accessCode || '— none —'}</code>
                            {hasPermission('portal:access-codes') && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-light"
                                onClick={() => resetAccessCode('students', s)}
                                title={s.accessCode ? 'Issue a new code' : 'Issue a code'}
                              >
                                <i className="fas fa-rotate"></i>
                              </button>
                            )}
                          </div>
                        </td>
                        <td>{s.name}<br/><small className="text-secondary">{s.email}</small></td>
                        <td>{s.courseTitle}</td>
                        <td>
                          <div className="progress" style={{ height: '8px', width: '100px' }}>
                            <div className="progress-bar bg-success" style={{ width: `${s.progress}%` }}></div>
                          </div>
                          <small className="text-success">{s.progress}%</small>
                        </td>
                        <td>
                          <span className={`badge bg-${s.feeStatus === 'Paid' ? 'success' : s.feeStatus === 'Pending Verification' ? 'warning text-dark' : 'danger'}`}>{s.feeStatus}</span>
                        </td>
                        <td>
                          {s.certificateUrl ? (
                            <a href={s.certificateUrl} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-success"><i className="fas fa-certificate"></i> View</a>
                          ) : (
                            <span className="text-muted">None</span>
                          )}
                        </td>
                        <td>
                          <button className="btn btn-sm btn-outline-light me-1" onClick={() => openModal('student', idx)}>
                            <i className="fas fa-edit"></i>
                          </button>
                          <button className="btn btn-sm btn-custom-danger" onClick={() => deleteItem('student', idx)}>
                            <i className="fas fa-trash-alt"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'invoices' && <Invoices />}

        {/* Integrations Tab */}
        {activeTab === 'integrations' && (
          <div className="tab-panel active">
            <form onSubmit={handleSaveIntegrations}>
              {/* 1. EmailJS Service & Template Settings */}
              <div className="editor-card mb-4">
                <div className="editor-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <i className="fas fa-envelope-open-text text-danger fs-5"></i>
                    <h4 className="mb-0">EmailJS API & Live Service Configuration</h4>
                  </div>
                  <span className="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">
                    Estimate Quote Delivery
                  </span>
                </div>
                <div className="p-3">
                  <div className="alert alert-dark border-secondary d-flex align-items-start gap-3 mb-4" style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                    <i className="fas fa-info-circle text-primary fs-5 mt-1"></i>
                    <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      These credentials power live email dispatch when clients request a customized budget on the <strong>/estimate</strong> page. You can obtain these from your <a href="https://dashboard.emailjs.com/admin" target="_blank" rel="noopener noreferrer" className="text-danger fw-bold text-decoration-underline">EmailJS Dashboard</a>.
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label fw-bold text-white">EmailJS Service ID <span className="text-danger">*</span></label>
                      <div className="input-group">
                        <span className="input-group-text bg-dark border-secondary text-secondary"><i className="fas fa-server"></i></span>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="service_z32jhff"
                          value={integrations.emailjsServiceId || ''}
                          onChange={(e) => setIntegrations({ ...integrations, emailjsServiceId: e.target.value })}
                          required
                        />
                      </div>
                      <small className="text-secondary d-block mt-1">Found under <strong>Email Services</strong> (e.g. <code>service_z32jhff</code>)</small>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-bold text-white">EmailJS Template ID <span className="text-danger">*</span></label>
                      <div className="input-group">
                        <span className="input-group-text bg-dark border-secondary text-secondary"><i className="fas fa-file-alt"></i></span>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="template_9gp8ibt"
                          value={integrations.emailjsTemplateId || ''}
                          onChange={(e) => setIntegrations({ ...integrations, emailjsTemplateId: e.target.value })}
                          required
                        />
                      </div>
                      <small className="text-secondary d-block mt-1">Found under <strong>Email Templates</strong> (e.g. <code>template_9gp8ibt</code>)</small>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-bold text-white">EmailJS Public Key / User ID <span className="text-danger">*</span></label>
                      <div className="input-group">
                        <span className="input-group-text bg-dark border-secondary text-secondary"><i className="fas fa-key"></i></span>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="LNmbwvDQgt1xHywqs"
                          value={integrations.emailjsPublicKey || ''}
                          onChange={(e) => setIntegrations({ ...integrations, emailjsPublicKey: e.target.value })}
                          required
                        />
                      </div>
                      <small className="text-secondary d-block mt-1">Found in <strong>Account &rarr; Public Key</strong></small>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label fw-bold text-white">Target Proposal Recipient Email</label>
                      <div className="input-group">
                        <span className="input-group-text bg-dark border-secondary text-secondary"><i className="fas fa-at"></i></span>
                        <input
                          type="email"
                          className="form-control"
                          placeholder="nextvisionscreators@gmail.com"
                          value={integrations.emailAlertAddress || ''}
                          onChange={(e) => setIntegrations({ ...integrations, emailAlertAddress: e.target.value })}
                        />
                      </div>
                      <small className="text-secondary d-block mt-1">Estimates will be forwarded to this inbox.</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Webhooks & WhatsApp Alerts */}
              <div className="editor-card mb-4">
                <div className="editor-card-header">
                  <div className="d-flex align-items-center gap-2">
                    <i className="fab fa-whatsapp text-success fs-5"></i>
                    <h4 className="mb-0">Google Sheets Webhooks & WhatsApp Direct Alerts</h4>
                  </div>
                </div>
                <div className="p-3">
                  <div className="mb-3">
                    <label className="form-label">Google Sheets URL / Webhook Endpoint</label>
                    <input
                      type="url"
                      className="form-control"
                      placeholder="https://script.google.com/macros/s/..."
                      value={integrations.googleSheetsUrl || ''}
                      onChange={(e) => setIntegrations({ ...integrations, googleSheetsUrl: e.target.value })}
                    />
                    <small className="text-secondary d-block mt-1">Lead and project details automatically append to your spreadsheet.</small>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Team WhatsApp Alert Target (International format)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="923316996815"
                      value={integrations.whatsappAlertNumber || ''}
                      onChange={(e) => setIntegrations({ ...integrations, whatsappAlertNumber: e.target.value })}
                    />
                    <small className="text-secondary d-block mt-1">Instant chat notifications triggered on user submissions.</small>
                  </div>
                </div>
              </div>

              {/* Marketing & Tracking (Google Tag & Meta Pixel) */}
              <div className="card bg-surface border-0 shadow-sm mb-4">
                <div className="card-header bg-transparent border-bottom border-light border-opacity-10 py-3">
                  <div className="d-flex align-items-center gap-2">
                    <i className="fas fa-chart-line text-info"></i>
                    <h5 className="mb-0 fs-6 fw-semibold">Analytics, Google Tag &amp; Meta Pixel</h5>
                  </div>
                </div>
                <div className="p-3">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Google Analytics 4 Measurement ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="G-XXXXXXXXXX"
                        value={integrations.googleAnalyticsId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, googleAnalyticsId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Direct GA4 tracking tag. Leave blank if using GTM.</small>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Google Tag Manager (GTM) Container ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="GTM-XXXXXXX"
                        value={integrations.googleTagManagerId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, googleTagManagerId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Optional. Recommended if managing multiple tags via GTM.</small>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Meta / Facebook Pixel ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="1234567890123456"
                        value={integrations.metaPixelId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, metaPixelId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Numeric Meta Pixel ID for tracking conversions and page visits.</small>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">TikTok Pixel ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="C1234567890ABCDEF"
                        value={integrations.tiktokPixelId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, tiktokPixelId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">TikTok Ads pixel code for video and merchandise ad tracking.</small>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">LinkedIn Insight Tag Partner ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="1234567"
                        value={integrations.linkedinPartnerId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, linkedinPartnerId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">B2B conversion and visitor tracking for corporate gifts & services.</small>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Pinterest Tag ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="2612345678901"
                        value={integrations.pinterestTagId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, pinterestTagId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Pinterest visual ad conversion tracker.</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* Search Engine Verification & Live Chat */}
              <div className="card bg-surface border-0 shadow-sm mb-4">
                <div className="card-header bg-transparent border-bottom border-light border-opacity-10 py-3">
                  <div className="d-flex align-items-center gap-2">
                    <i className="fas fa-search-dollar text-warning"></i>
                    <h5 className="mb-0 fs-6 fw-semibold">Webmaster Verification &amp; Live Chat</h5>
                  </div>
                </div>
                <div className="p-3">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Google Search Console Verification Token</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="google-site-verification token or code"
                        value={integrations.googleSearchConsoleVerification || ''}
                        onChange={(e) => setIntegrations({ ...integrations, googleSearchConsoleVerification: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Verifies site ownership on Google Search Console for indexing.</small>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Bing Webmaster Verification Code</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="msvalidate.01 meta code"
                        value={integrations.bingVerification || ''}
                        onChange={(e) => setIntegrations({ ...integrations, bingVerification: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Verifies ownership for Microsoft Bing & Yahoo indexing.</small>
                    </div>
                    <div className="col-12">
                      <label className="form-label">Tawk.to Property ID / Direct Chat Key</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. 60a1b2c3d4e5f6... or property ID"
                        value={integrations.tawkToPropertyId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, tawkToPropertyId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Enables direct live customer support chat widget.</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Gateways & Custom Webhook */}
              <div className="card bg-surface border-0 shadow-sm mb-4">
                <div className="card-header bg-transparent border-bottom border-light border-opacity-10 py-3">
                  <div className="d-flex align-items-center gap-2">
                    <i className="fas fa-credit-card text-success"></i>
                    <h5 className="mb-0 fs-6 fw-semibold">Online Payments &amp; Custom Webhooks</h5>
                  </div>
                </div>
                <div className="p-3">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Stripe Publishable Key</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="pk_live_... or pk_test_..."
                        value={integrations.stripePublishableKey || ''}
                        onChange={(e) => setIntegrations({ ...integrations, stripePublishableKey: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Client-safe key for Stripe Checkout and direct card payments.</small>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">PayPal Client ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Client ID for PayPal Express Checkout"
                        value={integrations.paypalClientId || ''}
                        onChange={(e) => setIntegrations({ ...integrations, paypalClientId: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">PayPal standard checkout integration identifier.</small>
                    </div>
                    <div className="col-md-8">
                      <label className="form-label">Custom Webhook Endpoint URL</label>
                      <input
                        type="url"
                        className="form-control"
                        placeholder="https://your-crm-or-zapier.com/webhook"
                        value={integrations.customWebhookUrl || ''}
                        onChange={(e) => setIntegrations({ ...integrations, customWebhookUrl: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Forward new inquiries, leads & bookings to Zapier, Make, or custom CRM.</small>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label">Webhook Secret / Auth Header</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="Optional Secret Token"
                        value={integrations.webhookSecret || ''}
                        onChange={(e) => setIntegrations({ ...integrations, webhookSecret: e.target.value })}
                      />
                      <small className="text-secondary d-block mt-1">Bearer or signature token passed in webhook payload.</small>
                    </div>
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-3 mb-5">
                <button className="btn btn-custom btn-custom-primary" type="submit">
                  <i className="fas fa-save me-2"></i> Save Integrations &amp; API Keys
                </button>
              </div>
            </form>
          </div>
        )}

        {/* 2. General & SEO */}
        {activeTab === 'general' && (
          <div className="tab-panel active">
            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Website Identity &amp; SEO</h4>
              </div>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">SEO Page Title</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.general.title}
                    onChange={(e) => handleGeneralChange('general', 'title', e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">SEO Meta Description</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={siteData.general.description}
                    onChange={(e) => handleGeneralChange('general', 'description', e.target.value)}
                  ></textarea>
                </div>
              </div>
            </div>

            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Website Logo Configurations</h4>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Logo Type</label>
                  <select
                    className="form-select"
                    value={siteData.general.logoType}
                    onChange={(e) => handleGeneralChange('general', 'logoType', e.target.value)}
                  >
                    <option value="text">Icon + Text (Default)</option>
                    <option value="image">Image-Based Logo</option>
                  </select>
                </div>
                {siteData.general.logoType === 'text' ? (
                  <>
                    <div className="col-md-6">
                      <label className="form-label">Logo Icon (Font Awesome Class)</label>
                      <input
                        type="text"
                        className="form-control"
                        value={siteData.general.logoIcon}
                        onChange={(e) => handleGeneralChange('general', 'logoIcon', e.target.value)}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Navbar Logo Text</label>
                      <input
                        type="text"
                        className="form-control"
                        value={siteData.general.logoText}
                        onChange={(e) => handleGeneralChange('general', 'logoText', e.target.value)}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Footer Logo Text</label>
                      <input
                        type="text"
                        className="form-control"
                        value={siteData.general.footerLogoText}
                        onChange={(e) => handleGeneralChange('general', 'footerLogoText', e.target.value)}
                      />
                    </div>
                  </>
                ) : (
                  <div className="col-12">
                    <label className="form-label">Logo Image File / URL</label>
                    <input
                      type="text"
                      className="form-control"
                      value={siteData.general.logoImage}
                      onChange={(e) => handleGeneralChange('general', 'logoImage', e.target.value)}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Contact &amp; Business Information</h4>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={siteData.general.email}
                    onChange={(e) => handleGeneralChange('general', 'email', e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.general.phone}
                    onChange={(e) => handleGeneralChange('general', 'phone', e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">WhatsApp Number (e.g. 923316996815)</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.general.whatsapp}
                    onChange={(e) => handleGeneralChange('general', 'whatsapp', e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Business Hours</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.general.hours}
                    onChange={(e) => handleGeneralChange('general', 'hours', e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Physical Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.general.address}
                    onChange={(e) => handleGeneralChange('general', 'address', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 3. Hero & About */}
        {activeTab === 'hero-about' && (
          <div className="tab-panel active">
            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Hero Section Content</h4>
              </div>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Status Badge Text</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.hero.badge}
                    onChange={(e) => handleGeneralChange('hero', 'badge', e.target.value)}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Hero Tagline</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.hero.lead}
                    onChange={(e) => handleGeneralChange('hero', 'lead', e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Hero Title</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.hero.title}
                    onChange={(e) => handleGeneralChange('hero', 'title', e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Hero Subtitle / Description</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={siteData.hero.description}
                    onChange={(e) => handleGeneralChange('hero', 'description', e.target.value)}
                  ></textarea>
                </div>
              </div>
            </div>

            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">About Section Content</h4>
              </div>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label">Founder Photo Image URL</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.about.image}
                    onChange={(e) => handleGeneralChange('about', 'image', e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">About Welcome Title Line</label>
                  <input
                    type="text"
                    className="form-control"
                    value={siteData.about.lead}
                    onChange={(e) => handleGeneralChange('about', 'lead', e.target.value)}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">About Paragraph 1</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={siteData.about.paragraphs[0] || ''}
                    onChange={(e) => {
                      const newP = [...siteData.about.paragraphs];
                      newP[0] = e.target.value;
                      handleGeneralChange('about', 'paragraphs', newP);
                    }}
                  ></textarea>
                </div>
                <div className="col-12">
                  <label className="form-label">About Paragraph 2</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={siteData.about.paragraphs[1] || ''}
                    onChange={(e) => {
                      const newP = [...siteData.about.paragraphs];
                      newP[1] = e.target.value;
                      handleGeneralChange('about', 'paragraphs', newP);
                    }}
                  ></textarea>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Our Mission Statement</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={siteData.about.mission}
                    onChange={(e) => handleGeneralChange('about', 'mission', e.target.value)}
                  ></textarea>
                </div>
                <div className="col-md-6">
                  <label className="form-label">Our Vision Statement</label>
                  <textarea
                    className="form-control"
                    rows="3"
                    value={siteData.about.vision}
                    onChange={(e) => handleGeneralChange('about', 'vision', e.target.value)}
                  ></textarea>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Merchandise CMS Tab */}
        {activeTab === 'merchandise' && <MerchandiseCms />}

        {/* 4. Services Tab */}
        {activeTab === 'services' && (
          <ContentListTab
            config={CONTENT_TABS.services}
            items={siteData.services}
            openModal={openModal}
            deleteItem={deleteItem}
            reorderControls={reorderControls}
          />
        )}

        {/* 5. Courses Tab */}
        {activeTab === 'courses' && (
          <ContentListTab
            config={CONTENT_TABS.courses}
            items={siteData.courses}
            openModal={openModal}
            deleteItem={deleteItem}
            reorderControls={reorderControls}
          />
        )}

        {/* 6. Pricing Tab */}
        {activeTab === 'pricing' && (
          <div className="tab-panel active">
            <div className="editor-card-header mb-3">
              <h4 className="mb-0">Pricing Plans</h4>
              <div className="d-flex gap-2">
                <button className="btn-custom btn-custom-secondary btn-sm" onClick={handleAddPlanFeature}>
                  <i className="fas fa-list-ul"></i> Add feature row
                </button>
                <button className="btn-custom btn-custom-primary btn-sm" onClick={handleAddPlan}>
                  <i className="fas fa-plus"></i> Add Plan
                </button>
              </div>
            </div>

            {(!siteData.pricing || siteData.pricing.length === 0) && (
              <div className="editor-card text-center py-5">
                <i className="fas fa-tags fa-2x mb-3 d-block text-secondary" aria-hidden="true"></i>
                <p className="mb-3">No pricing plans yet.</p>
                <button className="btn-custom btn-custom-primary btn-sm" onClick={handleAddPlan}>
                  <i className="fas fa-plus"></i> Add your first plan
                </button>
              </div>
            )}

            <div className="row g-3">
              {(siteData.pricing || []).map((plan, planIdx) => (
                <div className="col-lg-4" key={planIdx}>
                  <div className={`editor-card h-100 ${plan.featured ? 'border border-primary' : ''}`}>
                    <div className="d-flex justify-content-between mb-3 align-items-center">
                      <h5 className="mb-0 text-primary">{plan.name} Plan</h5>
                      <div className="form-check form-switch">
                        <input
                           className="form-check-input"
                           type="checkbox"
                           id={`plan-${planIdx}-featured`}
                           checked={plan.featured}
                           onChange={(e) => handlePlanFeatured(planIdx, e.target.checked)}
                        />
                        <label className="form-check-label fs-7" htmlFor={`plan-${planIdx}-featured`}>
                           Featured
                        </label>
                        <button
                          className="btn btn-sm btn-custom-danger ms-2"
                          onClick={() => handleDeletePlan(planIdx)}
                          title={`Delete the ${plan.name} plan`}
                          aria-label={`Delete the ${plan.name} plan`}
                        >
                          <i className="fas fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Plan Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={plan.name}
                        onChange={(e) => handlePlanChange(planIdx, 'name', e.target.value)}
                      />
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label">Price</label>
                        <input
                          type="text"
                          className="form-control"
                          value={plan.price}
                          onChange={(e) => handlePlanChange(planIdx, 'price', e.target.value)}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Original Price</label>
                        <input
                          type="text"
                          className="form-control"
                          value={plan.original || ''}
                          onChange={(e) => handlePlanChange(planIdx, 'original', e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Price Period (leave blank for a fixed price)</label>
                      <input
                        type="text"
                        className="form-control"
                        value={plan.period ?? '/month'}
                        onChange={(e) => handlePlanChange(planIdx, 'period', e.target.value)}
                        placeholder="/month"
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Short Description</label>
                      <input
                        type="text"
                        className="form-control"
                        value={plan.description}
                        onChange={(e) => handlePlanChange(planIdx, 'description', e.target.value)}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Complimentary Value-Adds (one per line)</label>
                      <textarea
                        className="form-control"
                        rows="4"
                        value={(plan.complimentary || []).join('\n')}
                        onChange={(e) => handlePlanChange(planIdx, 'complimentary', e.target.value.split('\n'))}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Notes (one per line)</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={(plan.notes || []).join('\n')}
                        onChange={(e) => handlePlanChange(planIdx, 'notes', e.target.value.split('\n'))}
                      />
                    </div>
                    <hr className="my-3 opacity-10" />
                    <label className="form-label">Checklist Features</label>
                    <div className="features-edit-list mb-3">
                      {(plan.features || []).map((feat, featIdx) => (
                        <div className="input-group input-group-sm mb-2" key={featIdx}>
                          <div className="input-group-text">
                            <input
                              className="form-check-input"
                              type="checkbox"
                              checked={feat.included}
                              onChange={(e) => handlePlanFeatureChecklistChange(planIdx, featIdx, 'included', e.target.checked)}
                            />
                          </div>
                          <input
                            type="text"
                            className="form-control"
                            value={feat.name}
                            onChange={(e) => handlePlanFeatureChecklistChange(planIdx, featIdx, 'name', e.target.value)}
                          />
                          {/* Removing a row removes it from every plan, so the
                              comparison columns stay aligned. */}
                          <button
                            className="btn btn-outline-danger"
                            type="button"
                            onClick={() => handleRemovePlanFeature(featIdx)}
                            title="Remove this feature from all plans"
                            aria-label={`Remove "${feat.name}" from all plans`}
                          >
                            <i className="fas fa-xmark"></i>
                          </button>
                        </div>
                      ))}
                      {(plan.features || []).length === 0 && (
                        <p className="text-secondary small mb-0">
                          No feature rows. Use “Add feature row” above.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. Portfolio Tab */}
        {activeTab === 'portfolio' && (
          <>
            <ContentListTab
              config={CONTENT_TABS.portfolio}
              items={siteData.portfolio}
              openModal={openModal}
              deleteItem={deleteItem}
              reorderControls={reorderControls}
            />
            {/* Shorts are managed on the same tab as the portfolio — they are
                the same idea, one still and one vertical video. */}
            <ContentListTab
              config={CONTENT_TABS.shorts}
              items={siteData.shorts}
              openModal={openModal}
              deleteItem={deleteItem}
              reorderControls={reorderControls}
            />
          </>
        )}

        {/* 8. Testimonials Tab */}
        {activeTab === 'testimonials' && (
          <ContentListTab
            config={CONTENT_TABS.testimonials}
            items={siteData.testimonials}
            openModal={openModal}
            deleteItem={deleteItem}
            reorderControls={reorderControls}
          />
        )}

        {/* 9. Team Tab */}
        {activeTab === 'team' && (
          <ContentListTab
            config={CONTENT_TABS.team}
            items={siteData.team}
            openModal={openModal}
            deleteItem={deleteItem}
            reorderControls={reorderControls}
          />
        )}

        {/* Blog Articles Tab */}
        {activeTab === 'blogs' && (
          <div className="tab-panel active">
            <div className="editor-card">
              <div className="editor-card-header">
                <h4 className="mb-0">Blog Articles Manager</h4>
                <button className="btn-custom btn-custom-primary btn-sm" onClick={() => openModal('blog')}>
                  <i className="fas fa-plus"></i> New Article
                </button>
              </div>
              <div className="table-responsive p-3">
                <table className="table table-dark table-hover mb-0">
                  <thead>
                    <tr>
                      <th style={{width:'50px'}}>#</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Author</th>
                      <th>Date</th>
                      <th>Tags</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(siteData.posts || []).map((post, idx) => (
                      <tr key={idx}>
                        <td><span className="text-secondary fs-7">{idx + 1}</span></td>
                        <td>
                          <div className="fw-semibold" style={{maxWidth: '280px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{post.title}</div>
                          <small className="text-secondary">{post.slug}</small>
                        </td>
                        <td><span className="badge bg-info text-dark">{post.category}</span></td>
                        <td>{post.author}</td>
                        <td><span className="text-secondary" style={{fontSize:'0.82rem'}}>{post.date}</span></td>
                        <td>
                          <div style={{display:'flex', gap:'4px', flexWrap:'wrap'}}>
                            {(Array.isArray(post.tags) ? post.tags.slice(0,3) : []).map((tag, ti) => (
                              <span key={ti} className="badge" style={{background:'rgba(99,102,241,0.2)', color:'#a5b4fc', fontSize:'0.72rem'}}>#{tag}</span>
                            ))}
                          </div>
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            {reorderControls('blog', idx, (siteData.posts || []).length)}
                            <button className="btn btn-sm btn-outline-light me-1" onClick={() => openModal('blog', idx)} title="Edit">
                              <i className="fas fa-edit"></i>
                            </button>
                            <button className="btn btn-sm btn-custom-danger" onClick={() => deleteItem('blog', idx)} title="Delete">
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!siteData.posts || siteData.posts.length === 0) && (
                      <tr><td colSpan="7" className="text-center text-muted py-4">No articles yet. Click "New Article" to create your first post.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CASE STUDIES TAB PANEL */}
        {activeTab === 'case-studies' && (
          <div className="tab-panel active">
            <div className="editor-card">
              <div className="editor-card-header d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-1"><i className="fas fa-chart-line me-2 text-primary"></i>Case Studies Management</h4>
                  <p className="text-secondary small mb-0">Publish client success stories with dynamic Before vs. After metrics.</p>
                </div>
                <div className="d-flex gap-2">
                  <Link to="/case-studies" target="_blank" className="btn btn-sm btn-custom btn-custom-secondary">
                    <i className="fas fa-external-link-alt me-1"></i> Public Directory
                  </Link>
                  <button className="btn btn-sm btn-custom btn-custom-primary" onClick={() => openModal('caseStudy', null)}>
                    <i className="fas fa-plus me-1"></i> New Case Study
                  </button>
                </div>
              </div>

              <div className="table-responsive p-3">
                <table className="table table-dark table-hover mb-0">
                  <thead>
                    <tr>
                      <th style={{ width: '50px' }}>#</th>
                      <th>Project Title &amp; Slug</th>
                      <th>Client Name</th>
                      <th>Category</th>
                      <th>Metrics Count</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(siteData.caseStudies || []).map((cs, idx) => (
                      <tr key={cs.id || idx}>
                        <td><span className="text-secondary fs-7">{idx + 1}</span></td>
                        <td>
                          <div className="fw-semibold" style={{ maxWidth: '280px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {cs.title}
                          </div>
                          <small className="text-secondary">/case-studies/{cs.slug}</small>
                        </td>
                        <td>
                          <div className="text-info fw-medium">{cs.client_name}</div>
                          <small className="text-secondary">{cs.client_designation}</small>
                        </td>
                        <td>
                          <span className="badge bg-secondary">{cs.service_category}</span>
                        </td>
                        <td>
                          <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.18)', color: '#10b981' }}>
                            {(cs.metrics_before_after || []).length} Metrics
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`btn btn-sm ${cs.is_published !== false ? 'btn-success' : 'btn-outline-secondary'}`}
                            style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: '20px' }}
                            onClick={() => handleTogglePublishCaseStudy(idx)}
                            title="Click to toggle status"
                          >
                            <i className={`fas fa-${cs.is_published !== false ? 'check-circle' : 'eye-slash'} me-1`}></i>
                            {cs.is_published !== false ? 'Published' : 'Draft'}
                          </button>
                        </td>
                        <td>
                          <div className="d-flex align-items-center">
                            {reorderControls('caseStudy', idx, (siteData.caseStudies || []).length)}
                            <Link
                              to={`/case-studies/${cs.slug}`}
                              target="_blank"
                              className="btn btn-sm btn-outline-info me-1"
                              title="Preview Public Page"
                            >
                              <i className="fas fa-eye"></i>
                            </Link>
                            <button
                              className="btn btn-sm btn-outline-light me-1"
                              onClick={() => openModal('caseStudy', idx)}
                              title="Edit Case Study"
                            >
                              <i className="fas fa-edit"></i>
                            </button>
                            <button
                              className="btn btn-sm btn-custom-danger"
                              onClick={() => deleteItem('caseStudy', idx)}
                              title="Delete Case Study"
                            >
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {(!siteData.caseStudies || siteData.caseStudies.length === 0) && (
                      <tr>
                        <td colSpan="7" className="text-center text-muted py-4">
                          No case studies published yet. Click "New Case Study" above to create your first client success story.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </AdminShell>

      {/* Floating Action Bar at bottom */}
      <div className="bottom-action-bar">
        <div>
          <span className="text-secondary fs-7">Configure your options and save to build index.</span>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-custom btn-custom-secondary" onClick={onGoToHome}>
            Cancel
          </button>
          <button className="btn btn-custom btn-custom-primary" onClick={handleSaveChanges}>
            <i className="fas fa-save me-1"></i> Save Config
          </button>
        </div>
      </div>

      {/* VERIFY RECEIPT MODAL */}
      {verifyingReceipt !== null && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.85)', zIndex: 1060 }}>
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content text-white" style={{ background: '#1E293B', border: '1px solid var(--border-color)' }}>
              <div className="modal-header">
                <h5 className="modal-title text-warning"><i className="fas fa-money-check-alt me-2"></i>Verify Payment Screenshot</h5>
                <button type="button" className="close-btn text-white" style={{ border: 'none', background: 'none', fontSize: '1.5rem' }} onClick={() => setVerifyingReceipt(null)}>&times;</button>
              </div>
              <div className="modal-body text-center">
                <p>Verify bank transfer / transaction statement image details for <strong>{verifyingReceipt.item.name}</strong></p>
                {verifyingReceipt.item.receiptImage ? (
                  <img src={verifyingReceipt.item.receiptImage} alt="Payment Receipt" style={{ maxWidth: '100%', maxHeight: '450px', border: '1px solid #475569', borderRadius: '8px', objectFit: 'contain' }} />
                ) : (
                  <div className="p-5 text-muted bg-dark rounded">No receipt image uploaded by user.</div>
                )}
                <div className="mt-3 text-start">
                  <strong>Details:</strong>
                  <ul>
                    <li>Client/Student ID: <code>{verifyingReceipt.item.id}</code></li>
                    <li>Email Address: {verifyingReceipt.item.email}</li>
                    <li>Requested Fee: {verifyingReceipt.item.totalFee}</li>
                  </ul>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setVerifyingReceipt(null)}>Close</button>
                <button type="button" className="btn btn-success" onClick={() => handleApproveReceipt(verifyingReceipt.item, verifyingReceipt.type)}>
                  <i className="fas fa-check-circle me-1"></i> Approve &amp; Confirm Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      {modalType !== null && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.7)', zIndex: 1050 }}>
          <div className={`modal-dialog modal-dialog-centered ${modalType === 'blog' ? 'modal-xl' : ''}`}>
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingIndex !== null ? 'Edit' : 'Add'} {modalType === 'blog' ? 'Blog Article' : modalType === 'short' ? 'Short / Reel' : (modalType.charAt(0).toUpperCase() + modalType.slice(1))}
                </h5>
                <button type="button" className="close-btn" onClick={closeModal}>
                  &times;
                </button>
              </div>
              <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                {modalType === 'admin' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Talal Ahmad"
                        value={adminForm.name}
                        onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Admin Email or Login Username</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. nextvisionscreators@talal.com"
                        value={adminForm.email}
                        onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">{editingIndex !== null ? 'New Password (leave blank to keep unchanged)' : 'Password'}</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="••••••••"
                        value={adminForm.password}
                        onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">System Role</label>
                      <select
                        className="form-select"
                        value={adminForm.role}
                        onChange={(e) => setAdminForm({ ...adminForm, role: e.target.value })}
                      >
                        <option value="admin">Administrator (Full Access)</option>
                        <option value="editor">Editor (Content Only)</option>
                      </select>
                    </div>
                  </>
                )}

                {modalType === 'client' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Client ID (Unique)</label>
                      <input
                        type="text"
                        className="form-control"
                        value={clientForm.id}
                        disabled={editingIndex !== null}
                        onChange={(e) => setClientForm({ ...clientForm, id: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Client Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={clientForm.name}
                        onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Client Email</label>
                      <input
                        type="email"
                        className="form-control"
                        value={clientForm.email}
                        onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Project Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={clientForm.projectTitle}
                        onChange={(e) => setClientForm({ ...clientForm, projectTitle: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Project Status</label>
                      <select
                        className="form-select"
                        value={clientForm.status}
                        onChange={(e) => setClientForm({ ...clientForm, status: e.target.value })}
                      >
                        <option value="Briefing">Briefing</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Revisions">Revisions</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Project Milestones (Comma separated name:status)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Briefing:Done, Design:In Progress, Testing:Pending"
                        value={clientForm.milestones}
                        onChange={(e) => setClientForm({ ...clientForm, milestones: e.target.value })}
                      />
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label">Total Fee</label>
                        <input
                          type="text"
                          className="form-control"
                          value={clientForm.totalFee}
                          onChange={(e) => setClientForm({ ...clientForm, totalFee: e.target.value })}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Amount Paid</label>
                        <input
                          type="text"
                          className="form-control"
                          value={clientForm.amountPaid}
                          onChange={(e) => setClientForm({ ...clientForm, amountPaid: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Deadline Date</label>
                      <input
                        type="date"
                        className="form-control"
                        value={clientForm.deadline}
                        onChange={(e) => setClientForm({ ...clientForm, deadline: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Payment Status</label>
                      <select
                        className="form-select"
                        value={clientForm.paymentStatus}
                        onChange={(e) => setClientForm({ ...clientForm, paymentStatus: e.target.value })}
                      >
                        <option value="Unpaid">Unpaid</option>
                        <option value="Partial">Partial</option>
                        <option value="Paid">Paid</option>
                        <option value="Pending Verification">Pending Verification</option>
                      </select>
                    </div>
                  </>
                )}

                {modalType === 'student' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Student ID (Unique)</label>
                      <input
                        type="text"
                        className="form-control"
                        value={studentForm.id}
                        disabled={editingIndex !== null}
                        onChange={(e) => setStudentForm({ ...studentForm, id: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Student Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={studentForm.name}
                        onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Student Email</label>
                      <input
                        type="email"
                        className="form-control"
                        value={studentForm.email}
                        onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Course Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={studentForm.courseTitle}
                        onChange={(e) => setStudentForm({ ...studentForm, courseTitle: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Course Progress %</label>
                      <input
                        type="number"
                        className="form-control"
                        min="0"
                        max="100"
                        value={studentForm.progress}
                        onChange={(e) => setStudentForm({ ...studentForm, progress: parseInt(e.target.value, 10) || 0 })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Live Class Link (Meet/Zoom)</label>
                      <input
                        type="url"
                        className="form-control"
                        value={studentForm.classLink}
                        onChange={(e) => setStudentForm({ ...studentForm, classLink: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Certificate URL (Issue on 100% progress)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="https://nvc.com/certs/STU-101.pdf"
                        value={studentForm.certificateUrl}
                        onChange={(e) => setStudentForm({ ...studentForm, certificateUrl: e.target.value })}
                      />
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label">Total Course Fee</label>
                        <input
                          type="text"
                          className="form-control"
                          value={studentForm.totalFee}
                          onChange={(e) => setStudentForm({ ...studentForm, totalFee: e.target.value })}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">Amount Paid</label>
                        <input
                          type="text"
                          className="form-control"
                          value={studentForm.amountPaid}
                          onChange={(e) => setStudentForm({ ...studentForm, amountPaid: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-6">
                        <label className="form-label">Start Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={studentForm.startDate}
                          onChange={(e) => setStudentForm({ ...studentForm, startDate: e.target.value })}
                        />
                      </div>
                      <div className="col-6">
                        <label className="form-label">End Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={studentForm.endDate}
                          onChange={(e) => setStudentForm({ ...studentForm, endDate: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Fee Status</label>
                      <select
                        className="form-select"
                        value={studentForm.feeStatus}
                        onChange={(e) => setStudentForm({ ...studentForm, feeStatus: e.target.value })}
                      >
                        <option value="Unpaid">Unpaid</option>
                        <option value="Partial">Partial</option>
                        <option value="Paid">Paid</option>
                        <option value="Pending Verification">Pending Verification</option>
                      </select>
                    </div>
                  </>
                )}

                {modalType === 'service' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Service Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={serviceForm.title}
                        onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">FontAwesome Icon Class</label>
                      <input
                        type="text"
                        className="form-control"
                        value={serviceForm.icon}
                        onChange={(e) => setServiceForm({ ...serviceForm, icon: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Service Description</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={serviceForm.text}
                        onChange={(e) => setServiceForm({ ...serviceForm, text: e.target.value })}
                      ></textarea>
                    </div>
                  </>
                )}

                {modalType === 'course' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Course Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={courseForm.title}
                        onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Course Card Image URL</label>
                      <input
                        type="text"
                        className="form-control"
                        value={courseForm.image}
                        onChange={(e) => setCourseForm({ ...courseForm, image: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Course Brief Summary</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={courseForm.text}
                        onChange={(e) => setCourseForm({ ...courseForm, text: e.target.value })}
                      ></textarea>
                    </div>
                  </>
                )}

                {modalType === 'portfolio' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Project Title</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Bright Future Consultant — BMS"
                        value={portfolioForm.title}
                        onChange={(e) => setPortfolioForm({ ...portfolioForm, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Category</label>
                        <select
                          className="form-select"
                          value={portfolioForm.category}
                          onChange={(e) => setPortfolioForm({ ...portfolioForm, category: e.target.value })}
                        >
                          <option value="bms">BMS Systems</option>
                          <option value="video">Video</option>
                          <option value="design">Design</option>
                          <option value="marketing">Marketing</option>
                        </select>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Industry Category</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Education & Immigration Management"
                          value={portfolioForm.industryCategory || ''}
                          onChange={(e) => setPortfolioForm({ ...portfolioForm, industryCategory: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Preview Image / Screenshot URL</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="/images/bms/bfc-dashboard.svg"
                          value={portfolioForm.image}
                          onChange={(e) => setPortfolioForm({ ...portfolioForm, image: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Client Logo URL (Optional)</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="/images/bms/bfc-logo.webp"
                          value={portfolioForm.logo || ''}
                          onChange={(e) => setPortfolioForm({ ...portfolioForm, logo: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Live Project Demo URL</label>
                        <input
                          type="url"
                          className="form-control"
                          placeholder="https://bfc-bms.netlify.app"
                          value={portfolioForm.liveUrl || ''}
                          onChange={(e) => setPortfolioForm({ ...portfolioForm, liveUrl: e.target.value })}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Case Study Slug (Optional)</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="bright-future-consultant-bfc-bms"
                          value={portfolioForm.caseStudySlug || ''}
                          onChange={(e) => setPortfolioForm({ ...portfolioForm, caseStudySlug: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Short Description / Overview</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Project overview..."
                        value={portfolioForm.description || ''}
                        onChange={(e) => setPortfolioForm({ ...portfolioForm, description: e.target.value })}
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Key Modules / Features (One per line)</label>
                      <textarea
                        className="form-control"
                        rows="4"
                        placeholder="Leads and student management&#10;Universities and admissions&#10;Student and work visa case tracking"
                        value={portfolioForm.features || ''}
                        onChange={(e) => setPortfolioForm({ ...portfolioForm, features: e.target.value })}
                      />
                      <small className="text-secondary">Enter one key operational module per line</small>
                    </div>

                    {portfolioForm.category === 'video' && (
                      <div className="mb-3">
                        <label className="form-label">YouTube Video ID (e.g. qYgpnwH3F4M)</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="qYgpnwH3F4M"
                          value={portfolioForm.videoId || ''}
                          onChange={(e) => setPortfolioForm({ ...portfolioForm, videoId: e.target.value })}
                        />
                      </div>
                    )}
                  </>
                )}

                {modalType === 'short' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Short Title / Caption</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Instagram Reel — Brand Launch"
                        value={shortForm.title}
                        onChange={(e) => setShortForm({ ...shortForm, title: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">YouTube Video ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="qYgpnwH3F4M"
                        value={shortForm.videoId}
                        onChange={(e) => setShortForm({ ...shortForm, videoId: e.target.value.trim() })}
                      />
                      <small className="text-secondary">
                        Paste only the ID — the part after <code>youtube.com/shorts/</code> or <code>watch?v=</code>. Leave blank to show the card without playback.
                      </small>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Thumbnail Image URL (portrait 9:16 works best)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="https://... or /images/my-reel.jpg"
                        value={shortForm.thumbnail}
                        onChange={(e) => setShortForm({ ...shortForm, thumbnail: e.target.value })}
                      />
                      {shortForm.thumbnail && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                          <img
                            src={shortForm.thumbnail}
                            alt="Thumbnail preview"
                            style={{ width: 54, height: 96, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-color)' }}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                          <small className="text-secondary">Thumbnail preview</small>
                        </div>
                      )}
                      {!shortForm.thumbnail && shortForm.videoId && (
                        <small className="text-secondary d-block mt-1">
                          Tip: <code>{`https://img.youtube.com/vi/${shortForm.videoId}/hqdefault.jpg`}</code>
                        </small>
                      )}
                    </div>
                  </>
                )}

                {modalType === 'testimonial' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Author Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={testimonialForm.author}
                        onChange={(e) => setTestimonialForm({ ...testimonialForm, author: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Author Role / Designation</label>
                      <input
                        type="text"
                        className="form-control"
                        value={testimonialForm.role}
                        onChange={(e) => setTestimonialForm({ ...testimonialForm, role: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Author Avatar URL</label>
                      <input
                        type="text"
                        className="form-control"
                        value={testimonialForm.image}
                        onChange={(e) => setTestimonialForm({ ...testimonialForm, image: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Review Text</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={testimonialForm.text}
                        onChange={(e) => setTestimonialForm({ ...testimonialForm, text: e.target.value })}
                      ></textarea>
                    </div>
                  </>
                )}

                {modalType === 'team' && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Full Name</label>
                      <input
                        type="text"
                        className="form-control"
                        value={teamForm.name}
                        onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Role</label>
                      <input
                        type="text"
                        className="form-control"
                        value={teamForm.role}
                        onChange={(e) => setTeamForm({ ...teamForm, role: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Avatar Image URL or Path</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. /images/Abdullah Naimet.webp"
                        value={teamForm.image}
                        onChange={(e) => setTeamForm({ ...teamForm, image: e.target.value })}
                      />
                      {teamForm.image && (
                        <div className="mt-2 d-flex align-items-center gap-3 p-2 rounded" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                          <img 
                            src={teamForm.image.startsWith('http') || teamForm.image.startsWith('data:') ? teamForm.image : (teamForm.image.startsWith('/') ? teamForm.image : `/${teamForm.image}`)} 
                            alt="Preview" 
                            style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: '50%' }}
                            onError={(e) => { e.target.src = '/images/logo.webp'; }}
                          />
                          <small className="text-secondary">Avatar Live Preview</small>
                        </div>
                      )}
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Brief Biography</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        value={teamForm.bio}
                        onChange={(e) => setTeamForm({ ...teamForm, bio: e.target.value })}
                      ></textarea>
                    </div>
                    <div className="row g-2">
                      <div className="col-4">
                        <label className="form-label">Facebook</label>
                        <input
                          type="text"
                          className="form-control"
                          value={teamForm.social.facebook}
                          onChange={(e) => setTeamForm({
                            ...teamForm,
                            social: { ...teamForm.social, facebook: e.target.value }
                          })}
                        />
                      </div>
                      <div className="col-4">
                        <label className="form-label">Twitter</label>
                        <input
                          type="text"
                          className="form-control"
                          value={teamForm.social.twitter}
                          onChange={(e) => setTeamForm({
                            ...teamForm,
                            social: { ...teamForm.social, twitter: e.target.value }
                          })}
                        />
                      </div>
                      <div className="col-4">
                        <label className="form-label">LinkedIn</label>
                        <input
                          type="text"
                          className="form-control"
                          value={teamForm.social.linkedin}
                          onChange={(e) => setTeamForm({
                            ...teamForm,
                            social: { ...teamForm.social, linkedin: e.target.value }
                          })}
                        />
                      </div>
                    </div>
                  </>
                )}

                {modalType === 'blog' && (
                  <>
                    <div className="row g-2 mb-3">
                      <div className="col-8">
                        <label className="form-label">Article Title <span className="text-danger">*</span></label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. How to Grow Your YouTube Channel in 2025"
                          value={blogForm.title}
                          onChange={(e) => {
                            const title = e.target.value;
                            const autoSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                            setBlogForm({ ...blogForm, title, slug: autoSlug });
                          }}
                          required
                        />
                      </div>
                      <div className="col-4">
                        <label className="form-label">Category</label>
                        <select
                          className="form-select"
                          value={blogForm.category}
                          onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                        >
                          <option>YouTube</option>
                          <option>Video Editing</option>
                          <option>Digital Marketing</option>
                          <option>Social Media</option>
                          <option>Branding</option>
                          <option>Tutorials</option>
                          <option>Business</option>
                          <option>News</option>
                        </select>
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">URL Slug</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="auto-generated-from-title"
                        value={blogForm.slug}
                        onChange={(e) => setBlogForm({ ...blogForm, slug: e.target.value })}
                      />
                      <small className="text-secondary">Leave blank to auto-generate from title.</small>
                    </div>
                    <div className="row g-2 mb-3">
                      <div className="col-4">
                        <label className="form-label">Author</label>
                        <input
                          type="text"
                          className="form-control"
                          value={blogForm.author}
                          onChange={(e) => setBlogForm({ ...blogForm, author: e.target.value })}
                        />
                      </div>
                      <div className="col-4">
                        <label className="form-label">Publish Date</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. January 15, 2025"
                          value={blogForm.date}
                          onChange={(e) => setBlogForm({ ...blogForm, date: e.target.value })}
                        />
                      </div>
                      <div className="col-4">
                        <label className="form-label">Read Time</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. 5 min read"
                          value={blogForm.readTime}
                          onChange={(e) => setBlogForm({ ...blogForm, readTime: e.target.value })}
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Cover Image URL</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="https://images.unsplash.com/..."
                        value={blogForm.image}
                        onChange={(e) => setBlogForm({ ...blogForm, image: e.target.value })}
                      />
                      {blogForm.image && (
                        <div className="mt-2 d-flex align-items-center gap-2">
                          <img
                            src={blogForm.image}
                            alt="Cover Preview"
                            style={{ width: 80, height: 50, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border-color)' }}
                            onError={(e) => { e.target.style.display = 'none'; }}
                          />
                          <small className="text-secondary">Cover Preview</small>
                        </div>
                      )}
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Short Excerpt / Subtitle</label>
                      <textarea
                        className="form-control"
                        rows="2"
                        placeholder="A brief summary shown in the blog listing..."
                        value={blogForm.excerpt}
                        onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                      ></textarea>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Full Article Content</label>
                      <small className="text-secondary d-block mb-1">Separate paragraphs with a blank line or use \n\n between paragraphs.</small>
                      <textarea
                        className="form-control"
                        rows="8"
                        placeholder="Write the full article content here. Separate paragraphs with a blank line."
                        value={blogForm.content}
                        onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                        style={{ fontFamily: 'monospace', fontSize: '0.88rem' }}
                      ></textarea>
                    </div>
                    <div className="mb-3">
                      <label className="form-label">Tags <small className="text-secondary">(comma-separated)</small></label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="YouTube, Growth, SEO, Tutorial"
                        value={blogForm.tags}
                        onChange={(e) => setBlogForm({ ...blogForm, tags: e.target.value })}
                      />
                    </div>
                  </>
                )}

                {modalType === 'caseStudy' && (
                  <>
                    <div className="row g-2 mb-3">
                      <div className="col-md-8">
                        <label className="form-label">Case Study Title <span className="text-danger">*</span></label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Nasa Water Purification E-Commerce Success"
                          value={caseStudyForm.title}
                          onChange={(e) => {
                            const title = e.target.value;
                            const autoSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                            setCaseStudyForm({ ...caseStudyForm, title, slug: autoSlug });
                          }}
                          required
                        />
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">Category</label>
                        <select
                          className="form-select"
                          value={caseStudyForm.service_category}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, service_category: e.target.value })}
                        >
                          <option>Digital Marketing &amp; SEO</option>
                          <option>Video Editing</option>
                          <option>Graphic Design</option>
                          <option>YouTube Automation</option>
                          <option>E-Commerce</option>
                          <option>Business Management Systems</option>
                        </select>
                      </div>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label">Client / Company Name <span className="text-danger">*</span></label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Nasa Water Technologies"
                          value={caseStudyForm.client_name}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, client_name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Client Designation / Location</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. Head of Operations, Pakistan"
                          value={caseStudyForm.client_designation}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, client_designation: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label">URL Slug</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="auto-generated-slug"
                          value={caseStudyForm.slug}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, slug: e.target.value })}
                        />
                        <small className="text-secondary">Used in public URL: /case-studies/{caseStudyForm.slug || '...'}</small>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Header Theme Gradient</label>
                        <select
                          className="form-select"
                          value={caseStudyForm.cover_gradient}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, cover_gradient: e.target.value })}
                        >
                          <option value="maroon-indigo">Deep Maroon to Indigo (Brand Classic)</option>
                          <option value="emerald-dark">Emerald Green to Dark (Growth / E-Com)</option>
                          <option value="indigo-cyan">Indigo to Vivid Cyan (YouTube / Tech)</option>
                        </select>
                      </div>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-4">
                        <label className="form-label">Live System URL (Optional)</label>
                        <input
                          type="url"
                          className="form-control"
                          placeholder="https://example.netlify.app"
                          value={caseStudyForm.liveUrl || ''}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, liveUrl: e.target.value })}
                        />
                        <small className="text-secondary">Direct link to live client demo</small>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">Dashboard Preview Image URL</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="/images/bms/dashboard.png"
                          value={caseStudyForm.dashboard_image || ''}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, dashboard_image: e.target.value })}
                        />
                        <small className="text-secondary">Screenshot or SVG preview path</small>
                      </div>
                      <div className="col-md-4">
                        <label className="form-label">Client Logo URL</label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="/images/bms/logo.png"
                          value={caseStudyForm.logo_image || ''}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, logo_image: e.target.value })}
                        />
                        <small className="text-secondary">Client brand logo badge path</small>
                      </div>
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Executive Summary</label>
                      <textarea
                        className="form-control"
                        rows="2"
                        placeholder="1-2 sentences summarizing the project achievements..."
                        value={caseStudyForm.summary}
                        onChange={(e) => setCaseStudyForm({ ...caseStudyForm, summary: e.target.value })}
                      ></textarea>
                    </div>

                    <div className="row g-2 mb-3">
                      <div className="col-md-6">
                        <label className="form-label text-danger"><i className="fas fa-exclamation-triangle me-1"></i> The Challenge / Problem</label>
                        <textarea
                          className="form-control"
                          rows="4"
                          placeholder="Describe the initial bottlenecks, baseline performance, and roadblocks the client faced..."
                          value={caseStudyForm.challenge_text}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, challenge_text: e.target.value })}
                        ></textarea>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label text-success"><i className="fas fa-lightbulb me-1"></i> The NVC Solution</label>
                        <textarea
                          className="form-control"
                          rows="4"
                          placeholder="Explain the strategy, video production, funnels, and campaigns deployed to solve the issue..."
                          value={caseStudyForm.solution_text}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, solution_text: e.target.value })}
                        ></textarea>
                      </div>
                    </div>

                    {/* DYNAMIC BEFORE VS AFTER METRICS */}
                    <div className="mb-4 p-3 rounded" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)' }}>
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <label className="form-label mb-0 text-white"><i className="fas fa-chart-bar me-2 text-info"></i>Before vs. After Metrics Comparison</label>
                        <button type="button" className="btn btn-sm btn-outline-info" onClick={handleAddMetricRow}>
                          <i className="fas fa-plus me-1"></i> Add Metric Row
                        </button>
                      </div>

                      {(caseStudyForm.metrics_before_after || []).map((metric, mIdx) => (
                        <div className="row g-2 mb-2 align-items-center" key={mIdx}>
                          <div className="col-md-4">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Metric Name (e.g. Monthly Revenue)"
                              value={metric.metric_name}
                              onChange={(e) => handleMetricChange(mIdx, 'metric_name', e.target.value)}
                            />
                          </div>
                          <div className="col-md-2">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Before (e.g. $10K)"
                              value={metric.before_val}
                              onChange={(e) => handleMetricChange(mIdx, 'before_val', e.target.value)}
                            />
                          </div>
                          <div className="col-md-2">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="After (e.g. $45K)"
                              value={metric.after_val}
                              onChange={(e) => handleMetricChange(mIdx, 'after_val', e.target.value)}
                            />
                          </div>
                          <div className="col-md-3">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              placeholder="Growth (e.g. +350%)"
                              value={metric.growth_percentage}
                              onChange={(e) => handleMetricChange(mIdx, 'growth_percentage', e.target.value)}
                            />
                          </div>
                          <div className="col-md-1 text-end">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleRemoveMetricRow(mIdx)}
                              title="Delete Row"
                            >
                              <i className="fas fa-times"></i>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* DYNAMIC STRATEGY HIGHLIGHTS */}
                    <div className="mb-4 p-3 rounded" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)' }}>
                      <div className="d-flex justify-content-between align-items-center mb-3">
                        <label className="form-label mb-0 text-white"><i className="fas fa-check-circle me-2 text-success"></i>Key Strategy Execution Points</label>
                        <button type="button" className="btn btn-sm btn-outline-success" onClick={handleAddHighlight}>
                          <i className="fas fa-plus me-1"></i> Add Strategy Point
                        </button>
                      </div>

                      {(caseStudyForm.strategy_highlights || []).map((highlight, hIdx) => (
                        <div className="d-flex gap-2 mb-2" key={hIdx}>
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="e.g. High-fidelity 3D product render animations highlighting 7-stage RO filtration"
                            value={highlight}
                            onChange={(e) => handleHighlightChange(hIdx, e.target.value)}
                          />
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleRemoveHighlight(hIdx)}
                            title="Remove Point"
                          >
                            <i className="fas fa-times"></i>
                          </button>
                        </div>
                      ))}
                    </div>

                    {/* CLIENT TESTIMONIAL BLOCK */}
                    <div className="mb-4 p-3 rounded" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-color)' }}>
                      <label className="form-label text-white mb-2"><i className="fas fa-quote-left me-2 text-warning"></i>Client Testimonial (Optional)</label>
                      <div className="mb-2">
                        <textarea
                          className="form-control"
                          rows="2"
                          placeholder="Client review quote regarding the campaign or project..."
                          value={caseStudyForm.testimonial_quote}
                          onChange={(e) => setCaseStudyForm({ ...caseStudyForm, testimonial_quote: e.target.value })}
                        ></textarea>
                      </div>
                      <div className="row g-2">
                        <div className="col-md-8">
                          <input
                            type="text"
                            className="form-control form-control-sm"
                            placeholder="Testimonial Author Name (e.g. Engr. Farhan Malik)"
                            value={caseStudyForm.testimonial_author}
                            onChange={(e) => setCaseStudyForm({ ...caseStudyForm, testimonial_author: e.target.value })}
                          />
                        </div>
                        <div className="col-md-4">
                          <select
                            className="form-select form-select-sm"
                            value={caseStudyForm.testimonial_rating}
                            onChange={(e) => setCaseStudyForm({ ...caseStudyForm, testimonial_rating: parseInt(e.target.value, 10) || 5 })}
                          >
                            <option value={5}>⭐⭐⭐⭐⭐ (5 Stars)</option>
                            <option value={4}>⭐⭐⭐⭐ (4 Stars)</option>
                            <option value={3}>⭐⭐⭐ (3 Stars)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* PUBLISHED TOGGLE */}
                    <div className="form-check form-switch mb-2">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="caseStudyPublishToggle"
                        checked={caseStudyForm.is_published !== false}
                        onChange={(e) => setCaseStudyForm({ ...caseStudyForm, is_published: e.target.checked })}
                      />
                      <label className="form-check-label text-white ms-2" htmlFor="caseStudyPublishToggle">
                        Publish to Public Website Directory ({caseStudyForm.is_published !== false ? 'Live' : 'Draft / Hidden'})
                      </label>
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-custom btn-custom-secondary" onClick={closeModal}>
                  Close
                </button>
                <button type="button" className="btn btn-custom btn-custom-primary" onClick={submitModalForm}>
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
