import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Upload, Share2, TrendingUp, HardDrive, ArrowRight, CheckCircle2, XCircle, Landmark, Play, Download, ShieldCheck, Menu, X, Clock, FolderOpen } from 'lucide-react';
import { currentUserId } from '@/lib/session';
import { isInstalledApp } from '@/lib/app-mode';
import { Brand } from '@/components/Brand';
import { LegalFooter } from '@/components/LegalFooter';
import { StoreBadges } from '@/components/StoreBadges';
import { WebsiteAppPreview } from '@/components/WebsiteAppPreview';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { pageHead, site } from '@/lib/site';
import sharingHero from '@/assets/sharing-hero.jpg';
import upiLogo from '@/assets/payout-upi.svg';
import paypalLogo from '@/assets/payout-paypal-mark.png';
import tetherLogo from '@/assets/tether.png';
import { PAYOUT_METHODS, PAYOUT_METHODS_SENTENCE } from '@/lib/payouts';

export const Route = createFileRoute('/')({
  head: () =>
    pageHead(
      'Cloud Storage, Online File Sharing & Creator Tools',
      'Upload files, create expiring share links, and manage your cloud library across web and Android with Tanyora.',
      '/',
      false,
      {
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: site.name,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Web, Android',
            url: site.publicUrl,
            downloadUrl: site.playStoreUrl,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
        ],
      },
    ),
  component: Home,
});
const navigation = [{label:'Features',id:'features'}, {label:'How It Works',id:'how-it-works'}, {label:'Download App',id:'download-app'}, {label:'Compare',id:'compare'}, {label:'FAQ',id:'faq'}];
const steps = [
  { icon: Upload, title: 'Upload Your Files', text: 'Upload videos, images, audio and documents from your dashboard. Keep your files together, up to 1 TB each.' },
  { icon: Share2, title: 'Share Your Links', text: 'Choose how long your link stays available. Share it in chats, groups, channels or directly with friends.' },
  { icon: TrendingUp, title: 'Monetize Your Views', text: 'Earn $4.00 for every 1,000 eligible views, tracked on the website. Request a payout when your balance reaches $10.' },
];
const faqs = [
  ['What is Tanyora and how does it work?', 'Tanyora brings your files into one library. Upload from your account, create a share link and choose when it expires. Your creator earnings and views are available on the website.'],
  ['What can I upload, and how big?', 'Upload videos, images, audio, documents and archives, up to 1 TB per file. Only upload content you own or have permission to share.'],
  ['How do people open my shared files?', 'Share links open in the Tanyora Android app. People opening a link in a browser are offered the Android app installation page.'],
  ['Can I set a time limit on a link?', 'Yes. Choose 1 hour, 24 hours, 7 days, 30 days or Never expires when sharing. You can also remove a share or delete the file.'],
  ['How does the Creator Program work?', 'On the website you earn $4.00 per 1,000 eligible views and a 10% commission on the eligible view earnings of your referrals. There is no signup bonus. Earnings are subject to eligible activity, anti-fraud checks and our Terms of Service. The Android app focuses on file storage and sharing.'],
  ['How do I request a payout?', `Request a withdrawal from the website when your balance reaches $10. Available methods are ${PAYOUT_METHODS_SENTENCE}. Requests are reviewed and processed weekly.`],
  ['Can I invite other creators?', 'Yes. Your website account includes a referral link and referral tracking. Your referral rewards depend on the current program rules in your account.'],
  ['How do I report a file or get help?', 'Visit Report content for a content concern, or Contact support for account and product questions. Copyright requests can be submitted through the Copyright & DMCA page.'],
];
function Tag({ children }: { children: React.ReactNode }) { return <span className="website-tag"><span />{children}</span>; }
function CTA({children='Get Started Now'}:{children?:React.ReactNode}) {return <Button asChild size="lg" className="website-cta"><Link to="/auth" search={{ mode: 'signup' }}>{children}<ArrowRight aria-hidden="true" /></Link></Button>;}
function Home() {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  useEffect(() => { if (isInstalledApp()) currentUserId().then(uid => navigate({ to: uid ? '/dashboard' : '/auth', replace: true })); }, [navigate]);
  return <div className="landing">
    <a href="#main" className="website-skip">Skip to content</a>
    <header className="website-header"><div className="website-container website-header-inner"><Link to="/" aria-label="Tanyora home"><Brand /></Link><nav aria-label="Main navigation" className="website-desktop-nav">{navigation.map(n=><a key={n.id} href={`#${n.id}`}>{n.label}</a>)}<Link to="/cloud-storage">Cloud Storage</Link><Link to="/guides">Guides</Link></nav><div className="website-header-actions"><Button asChild variant="ghost" className="website-signin"><Link to="/auth" search={{ mode: 'login' }}>Sign in</Link></Button><Button asChild className="website-join"><Link to="/auth" search={{ mode: 'signup' }}>Join us</Link></Button><Button size="icon" variant="ghost" className="website-menu-button" aria-label={menu?'Close navigation':'Open navigation'} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</Button></div></div>{menu&&<nav className="website-mobile-nav" aria-label="Mobile navigation">{navigation.map(n=><a key={n.id} href={`#${n.id}`} onClick={()=>setMenu(false)}>{n.label}</a>)}<Link to="/cloud-storage" onClick={()=>setMenu(false)}>Cloud Storage</Link><Link to="/file-sharing" onClick={()=>setMenu(false)}>File Sharing</Link><Link to="/guides" onClick={()=>setMenu(false)}>Guides</Link></nav>}</header>
    <main id="main">
      <section className="website-hero website-container"><div className="website-hero-copy"><Tag>Upload, Share & Monetize</Tag><h1>Share Files,<br/><span>Monetize Views</span><br/>With Tanyora</h1><p>Store your files, share one link, and keep everything in your control. <strong>Turn eligible views into earnings</strong> with our website Creator Program.</p><Button asChild className="website-cta" size="lg"><Link to="/auth" search={{ mode: 'signup' }}><Upload aria-hidden="true"/>Start for Free</Link></Button><div className="website-facts"><div><span><HardDrive/></span><p><strong>Unlimited</strong><small>file sharing</small></p></div><div><span><TrendingUp/></span><p><strong>$4</strong><small>per 1,000 views</small></p></div></div><StoreBadges/></div><div className="website-hero-art"><img src={sharingHero} alt="Illustrative file cards and a weekly views chart showing 8,400 example views" width={1200} height={1008} fetchPriority="high" decoding="async"/></div></section>
      <section id="features" className="website-section website-container"><div className="website-section-heading"><Tag>Cloud Storage</Tag><h2>Why Tanyora Cloud Storage?</h2></div><div className="website-two-grid">{[{icon:HardDrive,title:'Store Files of Any Format',text:'Upload videos, images, audio, documents and archives, up to 1 TB each. Everything you share lives in one organised library.'},{icon:Share2,title:'Seamless Sharing',text:'Share any file with a simple link. Choose an expiry time and open shared content in the Tanyora Android app.'}].map((f,i)=><article className="website-feature" key={f.title}><span className="website-feature-ghost" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><span className="website-icon"><f.icon/></span><h3>{f.title}</h3><p>{f.text}</p></article>)}</div></section>
      <section id="how-it-works" className="website-section website-container"><div className="website-section-heading"><Tag>How It Works</Tag><h2>Start Sharing in <span>3 Simple Steps</span></h2><p>From your first upload to your next shared link, it's as easy as 1–2–3.</p></div><ol className="website-steps">{steps.map((f,i)=><li className="website-step" key={f.title}><span className="website-step-ghost" aria-hidden="true">{String(i+1).padStart(2,'0')}</span><span className="website-step-icon"><f.icon/></span><h3>{f.title}</h3><p>{f.text}</p>{i<steps.length-1&&<span className="website-step-arrow" aria-hidden="true"><ArrowRight/></span>}</li>)}</ol><div className="website-centered"><CTA/></div></section>
      <section id="compare" className="website-section website-container"><div className="website-section-heading"><h2>Why Choose <span>Tanyora?</span></h2><p>A closer look at the tools available for your files.</p></div><div className="website-comparison"><article className="website-compare-card website-preferred"><span className="website-label">ALL IN ONE PLACE</span><span className="website-compare-icon"><CheckCircle2/></span><h3>Tanyora</h3><ul>{['Videos, photos, audio and documents','Unlimited file sharing with one link','$4 per 1,000 eligible views','Expiring links with flexible time limits','Rename and organise your files','Custom video controls with 2x and 3x','Web dashboard and Android app'].map(t=><li key={t}><CheckCircle2/>{t}</li>)}</ul><CTA/></article><article className="website-compare-card"><span className="website-compare-icon website-neutral"><FolderOpen/></span><h3>Basic File Sharing</h3><ul>{['Send separate attachments to each person','Track shared content manually','Resend files when attachments expire','Keep copies across chats and folders','Playback depends on the receiving app','Features vary between providers'].map(t=><li key={t}><XCircle/>{t}</li>)}</ul></article></div></section>
      <section className="website-section website-payout-section" aria-labelledby="payout-heading"><div className="website-container"><div className="website-section-heading"><h2 id="payout-heading">Flexible <span>Payout Options</span></h2><p>Withdraw your creator earnings using your preferred payout method. Choose the option that works for you.</p></div><div className="website-payouts">{PAYOUT_METHODS.map((m)=><article key={m.value}><div className="website-payment-mark">{m.value==='upi'?<img className="website-upi-mark" src={upiLogo} alt="" width={160} height={64} loading="lazy"/>:m.value==='paypal'?<img className="website-paypal-mark" src={paypalLogo} alt="" width={64} height={72} loading="lazy"/>:m.value==='bank'?<span className="website-bank-mark"><Landmark aria-hidden="true"/></span>:<img className="website-usdt-mark" src={tetherLogo} alt="" width={64} height={64} loading="lazy"/>}</div><h3>{m.label}</h3><p>{m.hint}</p></article>)}</div><p className="website-payout-note"><ShieldCheck aria-hidden="true"/><span>Minimum withdrawal $10 · Payouts are reviewed and processed weekly</span></p></div></section>
      <section id="download-app" className="website-section website-container website-download"><div><Tag>Download Our App</Tag><h2>Access Files Anywhere<br/>with <span>Tanyora Mobile</span></h2><p>Watch and open shared files on the go. Keep your library close, wherever the day takes you.</p><ul className="website-mobile-features">{[{icon:Play,title:'Custom Video Playback',text:'Play, seek and choose playback speeds up to 3x.'},{icon:Download,title:'File Downloads',text:'Download your files to your device whenever you need them.'},{icon:Clock,title:'Share on Your Terms',text:'Choose how long a link works, from 1 hour to never.'}].map(f=><li key={f.title}><span><f.icon/></span><div><h3>{f.title}</h3><p>{f.text}</p></div></li>)}</ul><StoreBadges/></div><div className="website-download-phone"><WebsiteAppPreview/></div></section>
      <section className="website-section website-container"><div className="website-section-heading"><Tag>Inside the App</Tag><h2>See Tanyora in Action</h2><p>Your files, shared content and account, brought together in one app.</p></div><div className="website-previews">{[{screen:'home' as const,title:'Your files at a glance',text:'Storage, categories and recent files on one home screen.'},{screen:'upload' as const,title:'Upload in seconds',text:'Add photos, videos, documents and music to your cloud.'}].map(p=><article key={p.screen}><WebsiteAppPreview screen={p.screen}/><h3>{p.title}</h3><p>{p.text}</p></article>)}</div><p className="website-example-note">Real screens from the Tanyora Android app.</p></section>
      <section id="faq" className="website-section website-tinted"><div className="website-container"><div className="website-section-heading"><Tag>Help</Tag><h2>Frequently Asked <span>Questions</span></h2><p>Can't find an answer? <Link to="/contact">Contact support.</Link></p></div><Accordion type="single" collapsible defaultValue="faq-0" className="website-faq">{faqs.map(([q,a],i)=><AccordionItem value={`faq-${i}`} key={q}><AccordionTrigger>{q}</AccordionTrigger><AccordionContent>{a}{i===7&&<Link to="/content-reporting" className="website-report-link">Report content <ArrowRight size={14}/></Link>}</AccordionContent></AccordionItem>)}</Accordion></div></section>
      <section className="website-final website-container"><div><Tag>Free to Join</Tag><h2>Ready to Share Your First File?</h2><p>Free to join, unlimited file sharing and $4 per 1,000 eligible views. Creator earnings are subject to our <Link to="/terms">Terms of Service.</Link></p></div><CTA>Create Free Account</CTA></section>
    </main><LegalFooter variant="marketing"/>
  </div>;
}
