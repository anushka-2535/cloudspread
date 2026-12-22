import { Link } from 'react-router-dom';
import {
  ArrowRight, BarChart3, Cloud, FileSpreadsheet, Gauge,
  Layers3, MoveUpRight, ShieldCheck
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: FileSpreadsheet,
    title: 'One place for cloud spend',
    description: 'Bring manually recorded and CSV-imported billing into a clear, searchable expense history.'
  },
  {
    icon: Gauge,
    title: 'Budgets with useful alerts',
    description: 'Set monthly limits, understand what remains, and see when spend approaches a threshold.'
  },
  {
    icon: BarChart3,
    title: 'Reports you can act on',
    description: 'Compare providers and services, explore monthly trends, and export the records you need.'
  }
];

export default function Home() {
  const { user } = useAuth();
  const workspacePath = user ? '/dashboard' : '/login';

  return <div className="home-page">
    <header className="home-nav">
      <Link to="/" className="home-brand" aria-label="CloudSpend home">
        <span className="home-brand-icon"><Cloud size={21}/></span>
        <span>CloudSpend</span>
      </Link>
      <nav className="home-nav-links" aria-label="Main navigation">
        <a href="#features">Platform</a>
        <a href="#workflow">How it works</a>
      </nav>
      <div className="home-nav-actions">
        <Link className="home-signin" to={workspacePath}>{user ? 'Workspace' : 'Sign in'}</Link>
      </div>
    </header>

    <main>
      <section className="home-hero">
        <div className="home-hero-copy">
          <div className="home-eyebrow"><span/> CLOUD FINANCIAL OPERATIONS</div>
          <h1>Cloud costs,<br/><em>clear at a glance.</em></h1>
          <p className="home-lede">Bring cloud billing records, monthly budgets, and team visibility together in one calm, clear workspace.</p>
          <div className="home-hero-actions">
            <Link className="home-primary" to={workspacePath}>{user ? 'Open your dashboard' : 'Sign in to CloudSpend'}<ArrowRight size={17}/></Link>
            <a className="home-secondary" href="#features">Explore the platform</a>
          </div>
          <div className="home-trust-line"><ShieldCheck size={16}/>Role-based access · INR billing · AWS, Azure & GCP</div>
        </div>

        <div className="home-visual" aria-label="Illustration of the CloudSpend workspace">
          <div className="visual-glow"/>
          <div className="visual-orbit orbit-one"/>
          <div className="visual-orbit orbit-two"/>
          <div className="visual-card">
            <div className="visual-card-top"><div><span className="visual-overline">YOUR CLOUD WORKSPACE</span><strong>Spend, organized.</strong></div><span className="visual-status"><i/> Connected</span></div>
            <div className="visual-provider-list">
              <div className="visual-provider"><span className="provider-mark aws-mark">a</span><span><strong>Amazon Web Services</strong><small>Services · expenses · budgets</small></span><MoveUpRight size={16}/></div>
              <div className="visual-provider"><span className="provider-mark azure-mark">A</span><span><strong>Microsoft Azure</strong><small>Services · expenses · budgets</small></span><MoveUpRight size={16}/></div>
              <div className="visual-provider"><span className="provider-mark gcp-mark">G</span><span><strong>Google Cloud</strong><small>Services · expenses · budgets</small></span><MoveUpRight size={16}/></div>
            </div>
            <div className="visual-card-foot"><div className="visual-foot-icon"><Layers3 size={16}/></div><span><strong>One shared view</strong><small>Clear records for your whole team</small></span><ArrowRight size={16}/></div>
          </div>
          <div className="visual-float visual-float-top"><span className="float-icon"><Gauge size={16}/></span><span><strong>Budget-aware</strong><small>Know what remains</small></span></div>
          <div className="visual-float visual-float-bottom"><span className="float-icon violet"><BarChart3 size={16}/></span><span><strong>Ready to report</strong><small>Provider and service insights</small></span></div>
          <span className="visual-decoration deco-one"/><span className="visual-decoration deco-two"/>
        </div>
      </section>

      <section className="home-capability-strip" aria-label="CloudSpend capabilities">
        <span>BUILT FOR PRACTICAL FINOPS</span>
        <div><i/>Manual expense tracking</div><div><i/>CSV billing imports</div><div><i/>Monthly budget alerts</div><div><i/>Downloadable reports</div>
      </section>

      <section className="home-features" id="features">
        <div className="home-section-heading">
          <span className="home-section-kicker">A CLEARER WAY TO MANAGE SPEND</span>
          <h2>Less time piecing costs together.<br/><span>More time making informed decisions.</span></h2>
          <p>CloudSpend turns your billing records into a simple, shared view of cloud costs.</p>
        </div>
        <div className="home-feature-grid">
          {features.map(({ icon: Icon, title, description }, index) => <article className="home-feature-card" key={title}>
            <div className={`home-feature-icon feature-${index}`}><Icon size={20}/></div>
            <span className="home-feature-number">0{index + 1}</span>
            <h3>{title}</h3>
            <p>{description}</p>
            <Link to={workspacePath}>Explore workspace<ArrowRight size={14}/></Link>
          </article>)}
        </div>
      </section>

      <section className="home-workflow" id="workflow">
        <div className="workflow-intro">
          <span className="home-section-kicker">SIMPLE BY DESIGN</span>
          <h2>From billing record<br/>to clear next step.</h2>
          <p>No cloud-provider integrations or infrastructure access required. Your team stays in control of the billing data it records.</p>
          <Link className="workflow-link" to={workspacePath}>See your workspace<ArrowRight size={15}/></Link>
        </div>
        <div className="workflow-steps">
          <article><span className="workflow-step-icon"><FileSpreadsheet size={18}/></span><div><span>01 · COLLECT</span><h3>Enter or import expenses</h3><p>Record a cost manually or validate a billing CSV before importing.</p></div></article>
          <article><span className="workflow-step-icon"><Gauge size={18}/></span><div><span>02 · PLAN</span><h3>Set monthly budgets</h3><p>Track usage against one clear monthly organization budget.</p></div></article>
          <article><span className="workflow-step-icon"><BarChart3 size={18}/></span><div><span>03 · UNDERSTAND</span><h3>Review and share insights</h3><p>Compare providers, services, and months with exportable reports.</p></div></article>
        </div>
      </section>

      <section className="home-bottom-cta">
        <div><span className="home-section-kicker">A BETTER VIEW STARTS HERE</span><h2>Make cloud spend easier to understand.</h2><p>Bring your team’s billing records into one clear workspace.</p></div>
        <Link className="home-primary" to={workspacePath}>{user ? 'Go to dashboard' : 'Sign in to CloudSpend'}<ArrowRight size={17}/></Link>
      </section>
    </main>

    <footer className="home-footer"><Link to="/" className="home-brand"><span className="home-brand-icon"><Cloud size={18}/></span><span>CloudSpend</span></Link><span>Cloud cost management, made clear.</span><a href="#top" onClick={event => { event.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to top ↑</a></footer>
  </div>;
}
